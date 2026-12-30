import React from 'react';
import { useStudyMate } from '../../context/StudyMateContext';
import { Sparkles, Zap, Gem, X } from 'lucide-react';

export const XpToastContainer: React.FC = () => {
  const { activeToasts, dismissToast } = useStudyMate();

  if (!activeToasts || activeToasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none max-w-sm w-full">
      {activeToasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 bg-slate-900/95 border border-indigo-500/40 backdrop-blur-md rounded-2xl shadow-2xl text-white animate-slide-up transition-all hover:scale-102"
          style={{
            boxShadow: '0 10px 25px -5px rgba(99, 102, 241, 0.35), 0 8px 10px -6px rgba(99, 102, 241, 0.2)'
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-indigo-500/30">
              <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 text-base">
                  +{toast.amount} XP
                </span>
                {toast.gems && toast.gems > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-500/40">
                    <Gem className="w-3 h-3 text-cyan-400" /> +{toast.gems}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 font-medium truncate max-w-[200px]">
                {toast.reason}
              </p>
            </div>
          </div>

          <button
            onClick={() => dismissToast(toast.id)}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
