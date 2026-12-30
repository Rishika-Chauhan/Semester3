import React, { useState } from 'react';
import { 
  Layers, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  RotateCcw, 
  Plus, 
  Filter, 
  BrainCircuit, 
  ArrowRight, 
  BookOpen 
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { FlashcardCard } from './FlashcardCard';
import { isCardDue, getDeckStats } from '../../services/spacedRepetition';
import { Flashcard } from '../../types';

export const FlashcardDeck: React.FC = () => {
  const { 
    flashcards, 
    reviewFlashcard, 
    subjects, 
    selectedSubjectId, 
    setSelectedSubjectId, 
    addFlashcards, 
    triggerConfetti 
  } = useStudyMate();

  const [activeFilter, setActiveFilter] = useState<'due' | 'all' | 'mastered'>('due');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New card form state
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newTopic, setNewTopic] = useState('Core Foundations');
  const [newSubject, setNewSubject] = useState(selectedSubjectId || 'dsa');

  // Filter cards
  let filteredCards = flashcards;
  if (selectedSubjectId) {
    filteredCards = filteredCards.filter(c => c.subjectId === selectedSubjectId);
  }

  if (activeFilter === 'due') {
    filteredCards = filteredCards.filter(isCardDue);
  } else if (activeFilter === 'mastered') {
    filteredCards = filteredCards.filter(c => c.state === 'mastered');
  }

  const stats = getDeckStats(selectedSubjectId ? flashcards.filter(c => c.subjectId === selectedSubjectId) : flashcards);
  const activeCard = filteredCards[currentIndex];

  const handleRateCard = (rating: any) => {
    if (!activeCard) return;
    reviewFlashcard(activeCard.id, rating);
    
    // Move to next card
    if (currentIndex < filteredCards.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setCurrentIndex(0);
      triggerConfetti();
    }
  };

  const handleCreateCustomCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;

    const newCard: Flashcard = {
      id: `fc-custom-${Date.now()}`,
      subjectId: newSubject,
      topic: newTopic.trim() || 'General',
      front: newFront.trim(),
      back: newBack.trim(),
      repetitionNumber: 0,
      intervalDays: 1,
      easeFactor: 2.5,
      nextReviewDate: new Date().toISOString(),
      masteryScore: 0,
      state: 'new'
    };

    addFlashcards([newCard]);
    setNewFront('');
    setNewBack('');
    setIsAddModalOpen(false);
    triggerConfetti();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12 transition-colors duration-200">
      
      {/* Header & Stats Strip */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-2xl shadow-sm">
              🃏
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">AI Spaced Repetition Flashcards</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">SuperMemo SM-2 Leitner Algorithm for Long-Term Memory Retention</p>
            </div>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md shadow-amber-500/20 transition-all self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Add Custom Flashcard</span>
          </button>
        </div>

        {/* Deck Metric Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="rounded-2xl bg-amber-50/60 dark:bg-amber-950/40 p-4 border border-amber-200 dark:border-amber-800/80">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 block mb-1">
              Due Today
            </span>
            <span className="text-2xl font-black text-amber-700 dark:text-amber-400 font-mono">{stats.due}</span>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              Total in Deck
            </span>
            <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">{stats.total}</span>
          </div>

          <div className="rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/40 p-4 border border-emerald-200 dark:border-emerald-800/80">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 block mb-1">
              Mastered (21d+)
            </span>
            <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono">{stats.mastered}</span>
          </div>

          <div className="rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/40 p-4 border border-indigo-200 dark:border-indigo-800/80">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300 block mb-1">
              Deck Mastery
            </span>
            <span className="text-2xl font-black text-indigo-700 dark:text-indigo-400 font-mono">{stats.averageMastery}%</span>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            {[
              { id: 'due', label: `Due for Review (${stats.due})` },
              { id: 'all', label: `All Cards (${stats.total})` },
              { id: 'mastered', label: `Mastered (${stats.mastered})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  setActiveFilter(f.id as any);
                  setCurrentIndex(0);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeFilter === f.id
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Subject Filter */}
          <select
            value={selectedSubjectId || 'all'}
            onChange={(e) => {
              setSelectedSubjectId(e.target.value === 'all' ? null : e.target.value);
              setCurrentIndex(0);
            }}
            className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-amber-500 shadow-sm"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.icon} {s.name}</option>
            ))}
          </select>
        </div>

      </div>

      {/* Active Card Practice Area */}
      {filteredCards.length > 0 && activeCard ? (
        <div className="space-y-4">
          <FlashcardCard
            card={activeCard}
            onRate={handleRateCard}
            currentIndex={currentIndex}
            totalCards={filteredCards.length}
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-4 max-w-lg mx-auto bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 mx-auto">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white">All caught up!</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            {activeFilter === 'due'
              ? 'No cards due for review right now. SuperMemo algorithm has scheduled your next intervals!'
              : 'No cards found in this filter.'}
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={() => {
                setActiveFilter('all');
                setCurrentIndex(0);
              }}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 shadow-sm"
            >
              Review All Cards Anyway
            </button>
          </div>
        </div>
      )}

      {/* Add Custom Card Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <span>Create Flashcard</span>
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCustomCard} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  Subject & Topic
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value)}
                    placeholder="Topic (e.g. Trees)"
                    className="rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs text-slate-800 dark:text-slate-200 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  Front (Question / Concept)
                </label>
                <textarea
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  placeholder="What is the time complexity of QuickSort?"
                  rows={3}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                  Back (Answer & Explanation)
                </label>
                <textarea
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  placeholder="Average O(n log n), Worst-case O(n²)..."
                  rows={4}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newFront.trim() || !newBack.trim()}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-xs font-bold text-slate-950 shadow-md"
                >
                  Save Flashcard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
