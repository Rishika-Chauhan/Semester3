import React from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  Flame, 
  Clock, 
  BookOpen, 
  Trophy, 
  ArrowRight,
  BrainCircuit,
  Layers
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';

export const AnalyticsDashboard: React.FC = () => {
  const { 
    subjects, 
    stats, 
    quizzes, 
    flashcards, 
    setIsQuizModalOpen, 
    setSelectedSubjectId, 
    setActiveTab 
  } = useStudyMate();

  const totalCards = flashcards.length;
  const masteredCards = flashcards.filter(c => c.state === 'mastered').length;
  const learningCards = flashcards.filter(c => c.state === 'learning').length;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12 transition-colors duration-200">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <BarChart3 className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
            <span>Learning Analytics & Study Rhythm</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
            AI-driven diagnostics of your concept mastery, revision needs, and exam readiness
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-800 px-3.5 py-2 text-xs font-bold text-amber-900 dark:text-amber-300 shadow-sm">
            <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400 fill-amber-600 dark:fill-amber-400" />
            <span>{stats.streakDays} Day Streak</span>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 px-3.5 py-2 text-xs font-bold text-emerald-900 dark:text-emerald-300 shadow-sm">
            <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>{stats.totalStudyMinutes} Study Mins</span>
          </div>
        </div>
      </div>

      {/* 1. Subject Mastery Comparison Bars */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <span>Subject Mastery Breakdown</span>
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Average: 63% Mastery</span>
        </div>

        <div className="space-y-4">
          {subjects.map((sub) => (
            <div key={sub.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <div className="flex items-center gap-2">
                  <span>{sub.icon}</span>
                  <span className="text-slate-900 dark:text-slate-100">{sub.name}</span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">({sub.code})</span>
                </div>
                <span className="font-mono text-indigo-700 dark:text-indigo-400">{sub.progress}%</span>
              </div>
              <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden shadow-inner">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    sub.progress >= 75 
                      ? 'bg-gradient-to-r from-emerald-500 to-cyan-500' 
                      : sub.progress >= 50 
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-500' 
                      : 'bg-gradient-to-r from-amber-500 to-rose-500'
                  }`}
                  style={{ width: `${sub.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Concept Health Matrix: Strong vs Needs Revision */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Strong Topics */}
        <div className="glass-panel rounded-3xl p-6 space-y-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <span>Strong Concepts (Mastered)</span>
            </h3>
            <span className="rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold px-2 py-0.5 border border-emerald-300 dark:border-emerald-800">
              High Confidence
            </span>
          </div>

          <div className="space-y-2">
            {stats.strongTopics.map((topic, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 shadow-sm">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{topic}</span>
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">95%+ Recall</span>
              </div>
            ))}
          </div>
        </div>

        {/* Weak Topics */}
        <div className="glass-panel rounded-3xl p-6 space-y-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              <span>Concepts Needing Revision</span>
            </h3>
            <span className="rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold px-2 py-0.5 border border-amber-300 dark:border-amber-800">
              Action Required
            </span>
          </div>

          <div className="space-y-2">
            {stats.weakTopics.map((topic, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 shadow-sm">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{topic}</span>
                <button
                  onClick={() => {
                    setSelectedSubjectId('os');
                    setIsQuizModalOpen(true);
                  }}
                  className="text-[11px] font-bold text-amber-800 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-200 underline"
                >
                  Practice Quiz →
                </button>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* 3. Spaced Repetition Flashcard Health */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <span>Memory Retention & Spaced Repetition Stats</span>
          </h2>
          <button
            onClick={() => setActiveTab('flashcards')}
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500"
          >
            Launch Review Deck →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 text-center">
            <span className="text-3xl font-black text-slate-900 dark:text-white font-mono">{totalCards}</span>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold mt-1">Total Active Cards</p>
          </div>
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 p-4 text-center">
            <span className="text-3xl font-black text-amber-700 dark:text-amber-400 font-mono">{learningCards}</span>
            <p className="text-xs text-amber-800 dark:text-amber-300 font-bold mt-1">In Learning Phase</p>
          </div>
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 p-4 text-center">
            <span className="text-3xl font-black text-emerald-700 dark:text-emerald-400 font-mono">{masteredCards}</span>
            <p className="text-xs text-emerald-800 dark:text-emerald-300 font-bold mt-1">Fully Mastered (21d+)</p>
          </div>
        </div>
      </div>

    </div>
  );
};
