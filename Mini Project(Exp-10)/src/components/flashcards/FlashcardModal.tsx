import React, { useState, useEffect } from 'react';
import { 
  X, 
  Layers, 
  Sparkles, 
  RotateCcw, 
  CheckCircle2, 
  Clock, 
  BrainCircuit, 
  ArrowRight,
  Flame,
  Award
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { FlashcardCard } from './FlashcardCard';
import { isCardDue, getDeckStats } from '../../services/spacedRepetition';
import { ReviewRating } from '../../services/spacedRepetition';

interface FlashcardModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjectId?: string | null;
  packTitle?: string | null;
}

export const FlashcardModal: React.FC<FlashcardModalProps> = ({
  isOpen,
  onClose,
  subjectId,
  packTitle
}) => {
  const { flashcards, reviewFlashcard, subjects, triggerConfetti } = useStudyMate();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [completed, setCompleted] = useState(false);

  // Filter cards by subject if specified
  const deckCards = subjectId 
    ? flashcards.filter(c => c.subjectId === subjectId) 
    : flashcards;

  const currentCard = deckCards[currentIndex];
  const activeSubject = subjects.find(s => s.id === subjectId);

  // Reset index when modal opens or subject changes
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setCompleted(false);
    }
  }, [isOpen, subjectId]);

  if (!isOpen) return null;

  const handleRateCard = (rating: ReviewRating) => {
    if (!currentCard) return;
    reviewFlashcard(currentCard.id, rating);

    if (currentIndex < deckCards.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setCompleted(true);
      triggerConfetti();
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setCompleted(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in font-sans">
      <div className="relative w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6 text-slate-900 dark:text-slate-100">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4 pr-10">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-xl shadow-xs flex-shrink-0">
            <Layers className="h-5 w-5" />
          </div>
          <div className="space-y-0.5 truncate">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                SM-2 Spaced Repetition
              </span>
              {activeSubject && (
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  • {activeSubject.name}
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
              {packTitle || 'Flashcards Review'}
            </h2>
          </div>
        </div>

        {/* Deck Content */}
        {deckCards.length === 0 ? (
          <div className="text-center py-12 space-y-3">
            <Layers className="h-12 w-12 text-slate-400 mx-auto opacity-50" />
            <h3 className="text-base font-bold">No Flashcards Available in this Pack</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Upload lecture notes to automatically generate smart SM-2 flashcard decks.
            </p>
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold"
            >
              Close
            </button>
          </div>
        ) : completed ? (
          /* Completion State */
          <div className="text-center py-10 space-y-5">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 mx-auto text-2xl shadow-lg animate-bounce">
              🎉
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Pack Flashcards Completed!
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto font-medium">
                You reviewed all <strong className="text-slate-900 dark:text-white">{deckCards.length} cards</strong> in this study pack. Spaced repetition intervals have been recalculated for your upcoming exams.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleRestart}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Review Again</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold shadow-md shadow-indigo-600/30 transition-all"
              >
                Done with Pack
              </button>
            </div>
          </div>
        ) : (
          /* Active Flashcard Review */
          <div className="space-y-5">
            {/* Progress Header */}
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-500 dark:text-slate-400">
                Card <strong className="text-indigo-600 dark:text-indigo-400">{currentIndex + 1}</strong> of {deckCards.length}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
                Topic: {currentCard?.topic}
              </span>
            </div>

            {/* Flashcard Component */}
            {currentCard && (
              <FlashcardCard
                card={currentCard}
                onRate={handleRateCard}
                currentIndex={currentIndex}
                totalCards={deckCards.length}
                key={currentCard.id}
              />
            )}
          </div>
        )}

      </div>
    </div>
  );
};
