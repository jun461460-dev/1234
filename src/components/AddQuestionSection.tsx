import { useState, useRef, ChangeEvent } from 'react';
import { Camera, Image as ImageIcon, Loader2, Sparkles, Save, X, Edit3, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { recognizeQuestion, generateVariants } from '../lib/gemini';
import { saveWrongQuestion } from '../lib/storage';
import { WrongQuestion, QuestionVariant } from '../types';
import { cn } from '../lib/utils';

export default function AddQuestionSection({ onSaved }: { onSaved: () => void }) {
  const [step, setStep] = useState<'upload' | 'recognize' | 'variants' | 'result'>('upload');
  const [image, setImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Recognition state
  const [recognizedData, setRecognizedData] = useState<Partial<WrongQuestion>>({});
  const [variants, setVariants] = useState<QuestionVariant[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMimeType(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      setImage(reader.result as string);
      startRecognition(reader.result as string, file.type);
    };
    reader.readAsDataURL(file);
  };

  const startRecognition = async (img: string, type: string) => {
    setLoading(true);
    setError(null);
    setStep('recognize');
    try {
      const data = await recognizeQuestion(img, type);
      setRecognizedData(data);
    } catch (err) {
      setError('识别失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateVariants = async () => {
    if (!recognizedData.knowledgePoint || !recognizedData.content) return;
    setLoading(true);
    setStep('variants');
    try {
      const result = await generateVariants(recognizedData.knowledgePoint, recognizedData.content);
      setVariants(result);
    } catch (err) {
      setError('生成举一反三失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    const item: WrongQuestion = {
      id: Date.now().toString(),
      originalImage: image || undefined,
      originalContent: recognizedData.content || '',
      originalOptions: recognizedData.options,
      userAnswer: recognizedData.userAnswer,
      correctAnswer: recognizedData.correctAnswer,
      knowledgePoint: recognizedData.knowledgePoint || '未分类',
      variants,
      createdAt: Date.now(),
    };
    saveWrongQuestion(item);
    onSaved();
  };

  if (step === 'upload') {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-6 bg-white rounded-3xl border-2 border-dashed border-neutral-200 hover:border-blue-400 transition-colors">
        <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-6">
          <Camera className="text-blue-600 w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold mb-2">拍摄错题</h2>
        <p className="text-neutral-500 text-center mb-8 max-w-xs">
          支持拍照或从相册选择，系统将自动识别知识点并生成变式
        </p>
        
        <div className="flex flex-col gap-3 w-full">
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
          >
            <Camera className="w-5 h-5" />
            立即拍摄 / 上传
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImageUpload} 
            accept="image/*" 
            className="hidden" 
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <button 
        onClick={() => setStep('upload')}
        className="flex items-center gap-1 text-neutral-500 hover:text-neutral-900 transition-colors"
      >
        <X className="w-4 h-4" />
        <span>重选图片</span>
      </button>

      {/* Image Preview */}
      {image && (
        <div className="relative rounded-2xl overflow-hidden border border-neutral-200">
          <img src={image} alt="Original" className="w-full max-h-64 object-contain bg-neutral-900" />
        </div>
      )}

      {/* Recognition Result */}
      {step === 'recognize' && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-neutral-100 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <CheckCircle2 className="text-green-500 w-5 h-5" />
              识别结果
            </h3>
            {loading && <Loader2 className="w-5 h-5 animate-spin text-blue-600" />}
          </div>

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-4">
              <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
              <p className="text-neutral-500 animate-pulse">正在提取题目与知识点...</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider">核心知识点</label>
                <input 
                  value={recognizedData.knowledgePoint || ''} 
                  onChange={(e) => setRecognizedData({...recognizedData, knowledgePoint: e.target.value})}
                  className="w-full bg-blue-50/50 border-none rounded-xl px-4 py-3 font-medium focus:ring-2 focus:ring-blue-500 transition-all"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider">题目内容</label>
                <textarea 
                  value={recognizedData.content || ''} 
                  onChange={(e) => setRecognizedData({...recognizedData, content: e.target.value})}
                  className="w-full min-h-[120px] bg-neutral-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 transition-all resize-none"
                />
              </div>

              {recognizedData.options && recognizedData.options.length > 0 && (
                <div className="space-y-2">
                   <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider">选项</label>
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                     {recognizedData.options.map((opt, i) => (
                       <div key={i} className="bg-neutral-50 rounded-lg px-3 py-2 text-sm">{opt}</div>
                     ))}
                   </div>
                </div>
              )}

              <button 
                onClick={handleGenerateVariants}
                disabled={!recognizedData.content}
                className="w-full bg-neutral-900 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-neutral-800 transition-all disabled:opacity-50"
              >
                <Sparkles className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                生成举一反三
              </button>
            </div>
          )}
        </div>
      )}

      {/* Variants Results */}
      {step === 'variants' && (
        <div className="space-y-6">
           <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">举一反三题目</h3>
              {loading && <Loader2 className="w-5 h-5 animate-spin text-blue-600" />}
           </div>

           {loading ? (
             <div className="bg-white rounded-3xl p-12 flex flex-col items-center justify-center gap-4 shadow-sm">
               <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
               <p className="text-neutral-500 animate-pulse">正在为您量身定制变式题目...</p>
             </div>
           ) : (
             <>
               <div className="space-y-4">
                 {variants.map((v, i) => (
                   <motion.div 
                     initial={{ opacity: 0, x: -10 }}
                     animate={{ opacity: 1, x: 0 }}
                     transition={{ delay: i * 0.1 }}
                     key={i} 
                     className="bg-white rounded-2xl p-5 shadow-sm border border-neutral-100 space-y-3"
                   >
                     <div className="flex items-center gap-2">
                       <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-lg flex items-center justify-center text-xs font-bold">变式{i+1}</span>
                     </div>
                     <p className="text-neutral-700 leading-relaxed whitespace-pre-wrap">{v.content}</p>
                     <div className="pt-3 border-t border-dashed border-neutral-100">
                        <p className="text-sm font-bold text-neutral-900 flex items-center gap-1 mb-1">
                          <CheckCircle2 className="w-3 h-3 text-green-500" />
                          答案
                        </p>
                        <p className="text-sm text-neutral-600 bg-green-50 rounded-lg p-2">{v.answer}</p>
                     </div>
                     <div className="pt-2">
                        <p className="text-xs font-bold text-neutral-400 uppercase tracking-tighter mb-1">易错点分析</p>
                        <p className="text-sm text-neutral-500 italic bg-amber-50/50 rounded-lg p-2 border-l-2 border-amber-300">{v.analysis}</p>
                     </div>
                   </motion.div>
                 ))}
               </div>

               <button 
                onClick={handleSave}
                className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
              >
                <Save className="w-5 h-5" />
                保存到错题本
              </button>
             </>
           )}
        </div>
      )}

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-2xl border border-red-100 text-sm flex items-center gap-2">
          <X className="w-4 h-4 cursor-pointer" onClick={() => setError(null)} />
          {error}
        </div>
      )}
    </div>
  );
}
