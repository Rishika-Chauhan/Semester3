import React, { useState, useEffect } from 'react';
import { 
  RotateCw, 
  Sparkles, 
  HelpCircle, 
  CheckCircle2, 
  ChevronRight,
  BookOpen
} from 'lucide-react';
import { Flashcard } from '../../types';
import { ReviewRating } from '../../services/spacedRepetition';

interface FlashcardCardProps {
  card: Flashcard;
  onRate: (rating: ReviewRating) => void;
  currentIndex: number;
  totalCards: number;
}

export const FlashcardCard: React.FC<FlashcardCardProps> = ({
  card,
  onRate,
  currentIndex,
  totalCards,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);

  // Keyboard shortcut listener (Space to flip, 1/2/3 to rate)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped(f => !f);
      } else if (isFlipped) {
        if (e.key === '1') {
          e.preventDefault();
          handleRate('hard');
        } else if (e.key === '2') {
          e.preventDefault();
          handleRate('good');
        } else if (e.key === '3') {
          e.preventDefault();
          handleRate('easy');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFlipped, card]);

  // Reset flip on new card
  useEffect(() => {
    setIsFlipped(false);
  }, [card.id]);

  const handleRate = (rating: ReviewRating) => {
    setIsFlipped(false);
    onRate(rating);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 transition-colors duration-200">
      
      {/* Top Card Counter */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-semibold">
        <div className="flex items-center gap-2">
          <span className="font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            {card.topic}
          </span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span>Repetition #{card.repetitionNumber || 0}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
            Card {currentIndex + 1} / {totalCards}
          </span>
        </div>
      </div>

      {/* 3D Flip Card Container */}
      <div
        onClick={() => setIsFlipped(!isFlipped)}
        className="relative h-80 sm:h-96 w-full cursor-pointer perspective-1000 select-none group"
      >
        <div
          className={`relative h-full w-full rounded-3xl transition-transform duration-500 transform-style-3d shadow-xl ${
            isFlipped ? 'rotate-y-180' : ''
          }`}
        >
          
          {/* Front Side */}
          <div className="absolute inset-0 h-full w-full rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-white via-slate-50 to-indigo-50/40 dark:from-slate-900 dark:via-slate-900/90 dark:to-indigo-950/40 p-8 flex flex-col justify-between backface-hidden shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                Question / Concept Prompt
              </span>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300">
                Space to Flip
              </span>
            </div>

            <div className="my-auto text-center space-y-4">
              <p className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-relaxed">
                {card.front}
              </p>
            </div>

            <div className="flex items-center justify-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
              <RotateCw className="h-3.5 w-3.5" />
              <span>Click or press Space to Reveal Answer</span>
            </div>
          </div>

          {/* Back Side */}
          <div className="absolute inset-0 h-full w-full rounded-3xl border border-indigo-200 dark:border-indigo-900/80 bg-gradient-to-br from-white via-indigo-50/40 to-slate-50 dark:from-slate-900 dark:via-indigo-950/40 dark:to-slate-900 p-8 flex flex-col justify-between backface-hidden rotate-y-180 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Answer & Explanation
              </span>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-800 px-2.5 py-0.5 text-[10px] font-mono font-bold text-emerald-800 dark:text-emerald-300">
                Recall Verified
              </span>
            </div>

            <div className="my-auto text-center space-y-3 overflow-y-auto max-h-48 pr-2">
              <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed whitespace-pre-line">
                {card.back}
              </p>
            </div>

            <div className="text-center text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
              Rate your recall ease below (Keys: 1, 2, 3)
            </div>
          </div>

        </div>
      </div>

      {/* Spaced Repetition Rating Buttons */}
      {isFlipped ? (
        <div className="grid grid-cols-3 gap-3 pt-2">
          
          {/* Hard (1) */}
          <button
            onClick={() => handleRate('hard')}
            className="flex flex-col items-center justify-center p-3.5 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 hover:scale-[1.02] transition-all text-center group shadow-sm"
          >
            <span className="text-2xl mb-1">😕</span>
            <span className="text-xs font-bold text-rose-900 dark:text-rose-200">Hard</span>
            <span className="text-[10px] text-rose-700 dark:text-rose-300 font-semibold mt-0.5">Review 1d · Key [1]</span>
          </button>

          {/* Good (2) */}
          <button
            onClick={() => handleRate('good')}
            className="flex flex-col items-center justify-center p-3.5 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:scale-[1.02] transition-all text-center group shadow-sm"
          >
            <span className="text-2xl mb-1">😐</span>
            <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">Good</span>
            <span className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold mt-0.5">Review 3d · Key [2]</span>
          </button>

          {/* Easy (3) */}
          <button
            onClick={() => handleRate('easy')}
            className="flex flex-col items-center justify-center p-3.5 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 hover:scale-[1.02] transition-all text-center group shadow-sm"
          >
            <span className="text-2xl mb-1">😎</span>
            <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Easy</span>
            <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-semibold mt-0.5">Review 7d+ · Key [3]</span>
          </button>

        </div>
      ) : (
        <div className="flex justify-center pt-2">
          <button
            onClick={() => setIsFlipped(true)}
            className="flex items-center gap-2 px-8 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 transition-all"
          >
            <RotateCw className="h-4 w-4" />
            <span>Reveal Answer</span>
          </button>
        </div>
      )}

    </div>
  );
};
