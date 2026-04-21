import { GoogleGenAI, Type } from "@google/genai";
import { QuestionVariant } from "../types";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || ''
});

const model = "gemini-3-flash-preview";

function checkKey() {
  const key = process.env.GEMINI_API_KEY;
  // 在 AI Studio 平台内，如果 key 是占位符或为空，SDK 通常能自动处理
  // 这里只在检测到明确的 'undefined' 字符串（Vercel 常见构建错误）时发出强烈警告
  if (!key || key === 'undefined') {
    console.error("Gemini API Key is missing. If you are on Vercel, please check your Environment Variables.");
    return false;
  }
  return true;
}

export async function recognizeQuestion(imageData: string, mimeType: string) {
  checkKey(); // 仅作控制台提示，不再中断执行
  const prompt = `你是一个专业的全科教师。请识别图片中的错题内容。
提取以下信息：
1. 题目文本 (content)
2. 选项 (options, 如果有)
3. 用户答案 (userAnswer, 如果有且可见)
4. 正准答案 (correctAnswer, 如果有且可见)
5. 核心知识点 (knowledgePoint, 如"一元二次方程根的判别式")

请以JSON格式返回。尽量准确识别题目和选项中的符号、公式。`;

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { inlineData: { data: imageData.split(',')[1], mimeType } },
          { text: prompt }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          content: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          userAnswer: { type: Type.STRING },
          correctAnswer: { type: Type.STRING },
          knowledgePoint: { type: Type.STRING },
        },
        required: ["content", "knowledgePoint"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
}

export async function generateVariants(knowledgePoint: string, originalQuestion: string): Promise<QuestionVariant[]> {
  const prompt = `基于知识点 "${knowledgePoint}" 和原始题目 "${originalQuestion}"，生成3道举一反三的变式题。
要求：
1. 覆盖同一知识点的不同角度或变式。
2. 难度与原题相当或略有梯度。
3. 每道题附带正确答案。
4. 解析需侧重易错点分析（例如："本题常见错误是忘记讨论二次项系数为零的情况"）。
以JSON数组形式返回，每个元素包含 content, options (可选), answer, analysis 字段。`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            answer: { type: Type.STRING },
            analysis: { type: Type.STRING },
          },
          required: ["content", "answer", "analysis"]
        }
      }
    }
  });

  return JSON.parse(response.text || '[]');
}
