import { useState, useRef } from 'react';
import { Trash2, ChevronRight, Printer, Share2, Search, Calendar, FileText, CheckCircle2, AlertCircle, X, Download, Loader2, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { WrongQuestion } from '../types';
import { deleteWrongQuestions } from '../lib/storage';
import { cn, formatDate } from '../lib/utils';
// @ts-ignore
import html2pdf from 'html2pdf.js';

export default function HistorySection({ questions, onRefresh }: { questions: WrongQuestion[], onRefresh: () => void }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailItem, setDetailItem] = useState<WrongQuestion | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPrinting, setIsPrinting] = useState(false);

  const printRef = useRef<HTMLDivElement>(null);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBatchDelete = () => {
    if (confirm(`确定要删除选中的 ${selectedIds.length} 条错题吗？`)) {
      deleteWrongQuestions(selectedIds);
      setSelectedIds([]);
      onRefresh();
    }
  };

  const handlePrint = async () => {
    if (selectedIds.length === 0) return;
    setIsPrinting(true);
    
    // Logic for generating PDF
    // We'll create a hidden div for PDF rendering
    const printableItems = questions.filter(q => selectedIds.includes(q.id));
    
    // Create elements for PDF
    const element = document.createElement('div');
    element.className = 'pdf-container p-8 space-y-12 bg-white text-black';
    element.style.width = '210mm'; // A4 width
    
    element.innerHTML = `
      <div style="text-align: center; margin-bottom: 40px; border-bottom: 2px solid #000; padding-bottom: 20px;">
        <h1 style="font-size: 24px; margin-bottom: 10px;">错题复习集</h1>
        <p style="color: #666; font-size: 12px;">生成时间: ${new Date().toLocaleString()}</p>
      </div>
      ${printableItems.map((q, idx) => `
        <div style="page-break-inside: avoid; margin-bottom: 40px; border-bottom: 1px dashed #eee; padding-bottom: 20px;">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 15px;">
            <span style="background: #000; color: #fff; padding: 2px 8px; border-radius: 4px; font-size: 14px; font-weight: bold;">原题 ${idx + 1}</span>
            <span style="color: #3b82f6; font-weight: bold;">知识点: ${q.knowledgePoint}</span>
          </div>
          <div style="margin-bottom: 20px; font-size: 16px; line-height: 1.6;">${q.originalContent}</div>
          <div style="display: flex; gap: 20px; margin-bottom: 20px; color: #666; font-size: 14px;">
            <span>答案: ${q.correctAnswer || '未填写'}</span>
          </div>
          
          <div style="margin-left: 20px;">
             ${q.variants.map((v, vIdx) => `
               <div style="margin-top: 25px; border-left: 3px solid #3b82f6; padding-left: 15px;">
                 <h4 style="margin: 0 0 10px 0; font-size: 14px; color: #3b82f6;">举一反三 ${vIdx + 1}</h4>
                 <div style="margin-bottom: 10px; font-size: 15px; line-height: 1.5;">${v.content}</div>
                 <div style="background: #f9fafb; padding: 10px; border-radius: 6px; font-size: 13px;">
                   <p style="margin: 0 0 5px 0;"><b>参考答案:</b> ${v.answer}</p>
                   <p style="margin: 0; color: #d97706;"><b>易错点分析:</b> ${v.analysis}</p>
                 </div>
               </div>
             `).join('')}
          </div>
        </div>
      `).join('')}
      <div style="text-align: center; color: #999; font-size: 10px; margin-top: 40px;">
        由 错题举一反三打印机 自动生成
      </div>
    `;

    const opt = {
      margin: 10,
      filename: `错题集_${new Date().getTime()}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm' as const, format: 'a4', orientation: 'portrait' as const }
    };

    try {
      await html2pdf().from(element).set(opt).save();
    } catch (err) {
      console.error(err);
      alert('PDF生成失败');
    } finally {
      setIsPrinting(false);
    }
  };

  const filteredQuestions = questions.filter(q => 
    q.knowledgePoint.toLowerCase().includes(searchQuery.toLowerCase()) || 
    q.originalContent.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-neutral-400">
        <FileText className="w-16 h-16 mb-4 opacity-20" />
        <p>还没有错题记录</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search & Actions */}
      <div className="flex flex-col gap-4">
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 group-focus-within:text-blue-500 transition-colors" />
          <input 
            type="text" 
            placeholder="搜索知识点或题目内容" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-neutral-200 rounded-2xl pl-11 pr-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all shadow-sm"
          />
        </div>

        <div className="flex items-center justify-between">
           <div className="flex items-center gap-2">
              <button 
                onClick={() => setSelectedIds(selectedIds.length === filteredQuestions.length ? [] : filteredQuestions.map(q => q.id))}
                className="text-xs font-bold text-neutral-500 hover:text-blue-600 transition-colors"
              >
                {selectedIds.length === filteredQuestions.length ? '取消全选' : '全选本页'}
              </button>
              {selectedIds.length > 0 && (
                <button 
                  onClick={handleBatchDelete}
                  className="flex items-center gap-1 text-xs font-bold text-red-500 hover:text-red-700 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  删除({selectedIds.length})
                </button>
              )}
           </div>

           <button 
             disabled={selectedIds.length === 0 || isPrinting}
             onClick={handlePrint}
             className={cn(
               "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all",
               selectedIds.length > 0 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-100 hover:bg-blue-700 active:scale-95" 
                : "bg-neutral-200 text-neutral-400 cursor-not-allowed"
             )}
           >
             {isPrinting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
             打印错题本 ({selectedIds.length})
           </button>
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {filteredQuestions.map((q) => (
          <div 
            key={q.id}
            className={cn(
              "group bg-white rounded-3xl p-5 border transition-all duration-200 flex items-start gap-4",
              selectedIds.includes(q.id) ? "border-blue-200 ring-2 ring-blue-50 bg-blue-50/20" : "border-neutral-100 shadow-sm"
            )}
          >
            <button 
              onClick={() => toggleSelect(q.id)}
              className={cn(
                "mt-1 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all",
                selectedIds.includes(q.id) ? "bg-blue-600 border-blue-600" : "border-neutral-300 hover:border-blue-400"
              )}
            >
              {selectedIds.includes(q.id) && <CheckCircle2 className="w-4 h-4 text-white" />}
            </button>

            <div className="flex-1 min-w-0" onClick={() => setDetailItem(q)}>
              <div className="flex items-center justify-between mb-2">
                <span className="inline-block px-2 py-1 bg-neutral-100 text-neutral-600 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                  {q.knowledgePoint}
                </span>
                <span className="text-[10px] text-neutral-400 font-medium">{formatDate(q.createdAt)}</span>
              </div>
              <p className="text-sm font-medium text-neutral-800 line-clamp-2 leading-relaxed">
                {q.originalContent}
              </p>
              <div className="mt-3 flex items-center gap-4 text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {q.variants.length} 变式
                </span>
              </div>
            </div>

            <button 
              onClick={() => setDetailItem(q)}
              className="mt-1 p-2 bg-neutral-50 rounded-xl text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        ))}
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {detailItem && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={() => setDetailItem(null)}
               className="absolute inset-0 bg-neutral-900/40 backdrop-blur-sm"
            />
            <motion.div 
               initial={{ opacity: 0, scale: 0.9, y: 20 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.9, y: 20 }}
               className="relative w-full max-w-lg bg-white rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
               {/* Modal Header */}
               <div className="p-6 border-b border-neutral-100 flex items-center justify-between shrink-0">
                  <div className="flex flex-col">
                    <h3 className="font-bold text-lg">错题详情</h3>
                    <span className="text-xs text-neutral-500">{formatDate(detailItem.createdAt)}</span>
                  </div>
                  <button onClick={() => setDetailItem(null)} className="p-2 hover:bg-neutral-100 rounded-full transition-colors">
                    <X className="w-5 h-5" />
                  </button>
               </div>

               {/* Modal Body */}
               <div className="p-6 overflow-y-auto space-y-8 pb-12">
                  <div className="space-y-3">
                    <label className="text-[10px] font-bold text-neutral-400 tracking-widest uppercase">原题内容</label>
                    <div className="bg-neutral-50 rounded-2xl p-4 text-sm text-neutral-800 leading-relaxed whitespace-pre-wrap">
                      {detailItem.originalContent}
                      {detailItem.originalOptions && (
                        <div className="mt-3 grid grid-cols-2 gap-2 opacity-80">
                          {detailItem.originalOptions.map((o, i) => <div key={i} className="text-xs">{o}</div>)}
                        </div>
                      )}
                    </div>
                  </div>

                  {detailItem.originalImage && (
                    <div className="space-y-3">
                        <label className="text-[10px] font-bold text-neutral-400 tracking-widest uppercase">原图附件</label>
                        <img src={detailItem.originalImage} className="w-full rounded-2xl border border-neutral-100" />
                    </div>
                  )}

                  <div className="space-y-3">
                    <label className="text-[10px] font-bold text-neutral-400 tracking-widest uppercase">正确答案</label>
                    <div className="bg-green-50 text-green-700 rounded-xl px-4 py-3 text-sm font-medium">
                      {detailItem.correctAnswer || '未解析出答案'}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] font-bold text-neutral-400 tracking-widest uppercase">举一反三变式</label>
                    {detailItem.variants.map((v, i) => (
                      <div key={i} className="border border-neutral-100 rounded-2xl p-5 space-y-4">
                         <div className="flex items-center gap-2">
                           <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-md text-[10px] font-bold uppercase">变式 {i+1}</span>
                         </div>
                         <p className="text-sm text-neutral-800 leading-relaxed whitespace-pre-wrap">{v.content}</p>
                         <div className="p-3 bg-neutral-50 rounded-xl space-y-2">
                            <p className="text-xs text-neutral-500 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-green-500" />
                              答案: <span className="text-neutral-900">{v.answer}</span>
                            </p>
                            <p className="text-xs text-amber-600 font-medium italic border-t border-neutral-200/50 pt-2 flex items-start gap-1">
                              <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                              分析: {v.analysis}
                            </p>
                         </div>
                      </div>
                    ))}
                  </div>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
