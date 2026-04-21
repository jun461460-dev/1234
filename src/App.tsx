import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, PlusCircle, Printer, History } from 'lucide-react';
import { AppTab, WrongQuestion } from './types';
import { getWrongQuestions } from './lib/storage';
import { cn } from './lib/utils';
import AddQuestionSection from './components/AddQuestionSection';
import HistorySection from './components/HistorySection';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('add');
  const [questions, setQuestions] = useState<WrongQuestion[]>([]);

  useEffect(() => {
    setQuestions(getWrongQuestions());
  }, []);

  const refreshHistory = () => {
    setQuestions(getWrongQuestions());
  };

  const navItems = [
    { id: 'add', label: '新错题', icon: PlusCircle },
    { id: 'history', label: '错题本', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans pb-24">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-neutral-200 px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Printer className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">错题举一反三打印机</h1>
          </div>
          {activeTab === 'history' && questions.length > 0 && (
             <div className="hidden sm:flex items-center gap-2 text-sm text-neutral-500">
                <History className="w-4 h-4" />
                <span>{questions.length} 条记录</span>
             </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {activeTab === 'add' ? (
            <motion.div
              key="add"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <AddQuestionSection onSaved={() => { refreshHistory(); setActiveTab('history'); }} />
            </motion.div>
          ) : (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <HistorySection questions={questions} onRefresh={refreshHistory} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white rounded-2xl shadow-xl border border-neutral-200 p-2 flex gap-1 z-50">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id as AppTab)}
            className={cn(
              "flex items-center gap-2 px-6 py-3 rounded-xl transition-all duration-200",
              activeTab === item.id
                ? "bg-blue-600 text-white shadow-lg shadow-blue-200"
                : "text-neutral-500 hover:bg-neutral-100"
            )}
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium whitespace-nowrap">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
