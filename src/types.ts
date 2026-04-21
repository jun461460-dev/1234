/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface QuestionVariant {
  content: string;
  options?: string[];
  answer: string;
  analysis: string;
}

export interface WrongQuestion {
  id: string;
  originalImage?: string;
  originalContent: string;
  originalOptions?: string[];
  userAnswer?: string;
  correctAnswer?: string;
  knowledgePoint: string;
  variants: QuestionVariant[];
  createdAt: number;
}

export type AppTab = 'add' | 'history';
