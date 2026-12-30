import React, { useState } from 'react';
import { 
  Trophy, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  Layers, 
  RefreshCw, 
  ArrowRight, 
  ChevronDown, 
  ChevronUp, 
  BookOpen, 
  Check, 
  X 
} from 'lucide-react';
import { QuizAttempt, Flashcard } from '../../types';
import { useStudyMate } from '../../context/StudyMateContext';

interface QuizResultsProps {
  attempt: QuizAttempt;
  onRetake: () => void;
  onDone: () => void;
}

export const QuizResults: React.FC<QuizResultsProps> = ({
  attempt,
  onRetake,
  onDone,
}) => {
  const { addFlashcards, setActiveTab, triggerConfetti } = useStudyMate();
  const [showReview, setShowReview] = useState(false);
  const [flashcardsCreated, setFlashcardsCreated] = useState(false);

  const { score, totalQuestions, percentage, diagnostics, questions, userAnswers, topic } = attempt;

  // Identify incorrect questions
  const wrongQuestions = questions.filter(q => userAnswers[q.id] !== q.correctIndex);

  const handleGenerateFlashcardsForMistakes = () => {
    if (wrongQuestions.length === 0) return;

    const newCards: Flashcard[] = wrongQuestions.map((q, idx) => ({
      id: `fc-mistake-${Date.now()}-${idx}`,
      subjectId: attempt.subjectId,
      topic: q.topicTag || topic,
      front: q.question,
      back: `Correct Answer: ${q.options[q.correctIndex]}\n\nExplanation: ${q.explanation}`,
      repetitionNumber: 0,
      intervalDays: 1,
      easeFactor: 2.5,
      nextReviewDate: new Date().toISOString(),
      masteryScore: 10,
      state: 'new'
    }));

    addFlashcards(newCards);
    setFlashcardsCreated(true);
    triggerConfetti();
  };

  let grade = 'F';
  let gradeColor = 'text-rose-600 dark:text-rose-400';
  if (percentage >= 90) { grade = 'A+'; gradeColor = 'text-emerald-600 dark:text-emerald-400'; }
  else if (percentage >= 80) { grade = 'A'; gradeColor = 'text-emerald-600 dark:text-emerald-400'; }
  else if (percentage >= 70) { grade = 'B'; gradeColor = 'text-indigo-600 dark:text-indigo-400'; }
  else if (percentage >= 60) { grade = 'C'; gradeColor = 'text-amber-600 dark:text-amber-400'; }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12 transition-colors duration-200">
      
      {/* 1. Score Summary Hero */}
      <div className="relative overflow-hidden glass-panel rounded-3xl p-8 text-center space-y-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 shadow-md">
            <Trophy className="h-8 w-8 text-indigo-600 dark:text-indigo-400 animate-bounce" />
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Quiz Diagnostic Summary
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Topic: {topic}
          </h1>
        </div>

        {/* Score Numbers */}
        <div className="flex items-center justify-center gap-8 py-2">
          <div>
            <span className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white font-mono">
              {score} / {totalQuestions}
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-1">Questions Correct</p>
          </div>

          <div className="h-12 w-px bg-slate-200 dark:bg-slate-800" />

          <div>
            <span className={`text-4xl sm:text-5xl font-black font-mono ${gradeColor}`}>
              {percentage}%
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-1">Accuracy Grade: {grade}</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="max-w-md mx-auto h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden shadow-inner">
          <div 
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-cyan-500 to-emerald-500 transition-all duration-700"
            style={{ width: `${percentage}%` }}
          />
        </div>

        {/* Diagnostics: Strong Areas vs Needs Revision */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left pt-4 border-t border-slate-100 dark:border-slate-800">
          
          {/* Strong Areas */}
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 p-4 space-y-2">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>Strong Areas</span>
            </div>
            {diagnostics.strongAreas && diagnostics.strongAreas.length > 0 ? (
              <ul className="space-y-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                {diagnostics.strongAreas.map((area, idx) => (
                  <li key={idx} className="flex items-center gap-1.5">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">✓</span> {area}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">No areas mastered in this round.</p>
            )}
          </div>

          {/* Needs Revision */}
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 p-4 space-y-2">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 text-xs font-bold uppercase tracking-wider">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>Needs Revision</span>
            </div>
            {diagnostics.weakAreas && diagnostics.weakAreas.length > 0 ? (
              <ul className="space-y-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                {diagnostics.weakAreas.map((area, idx) => (
                  <li key={idx} className="flex items-center gap-1.5">
                    <span className="text-amber-600 dark:text-amber-400 font-bold">⚠️</span> {area}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-emerald-700 dark:text-emerald-300 font-bold">Zero weak areas! Perfect accuracy.</p>
            )}
          </div>

        </div>

        {/* AI Recommendation Message */}
        <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 p-4 text-left flex items-start gap-3">
          <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-300">
              GenAmigo Personalized Study Advice
            </span>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">
              {diagnostics.recommendation}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          
          {wrongQuestions.length > 0 && !flashcardsCreated && (
            <button
              onClick={handleGenerateFlashcardsForMistakes}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-md shadow-purple-600/20 transition-all"
            >
              <Layers className="h-4 w-4" />
              <span>Create Flashcards for {wrongQuestions.length} Mistakes</span>
            </button>
          )}

          {flashcardsCreated && (
            <button
              onClick={() => setActiveTab('flashcards')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-md transition-all"
            >
              <Check className="h-4 w-4" />
              <span>Flashcards Created! Review Now</span>
            </button>
          )}

          <button
            onClick={onRetake}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retake Quiz</span>
          </button>

          <button
            onClick={onDone}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-md transition-all"
          >
            <span>Done</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

      </div>

      {/* 2. Toggle Detailed Question Breakdown */}
      <div className="space-y-4">
        <button
          onClick={() => setShowReview(!showReview)}
          className="w-full flex items-center justify-between p-4 rounded-2xl glass-panel text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm"
        >
          <span>Review All {questions.length} Questions & Explanations</span>
          {showReview ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showReview && (
          <div className="space-y-4">
            {questions.map((q, idx) => {
              const uChoice = userAnswers[q.id];
              const isCorrect = uChoice === q.correctIndex;

              return (
                <div 
                  key={q.id}
                  className={`glass-panel rounded-2xl p-5 space-y-3 border-l-4 bg-white dark:bg-slate-900 shadow-sm border-slate-200 dark:border-slate-800 ${
                    isCorrect ? 'border-l-emerald-500' : 'border-l-rose-500'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Question {idx + 1}</span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isCorrect ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                    }`}>
                      {isCorrect ? 'Correct (+1)' : 'Incorrect'}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-slate-900 dark:text-white">{q.question}</p>

                  <div className="space-y-1.5 pt-1">
                    {q.options.map((opt, optIdx) => {
                      const isSelectedOpt = uChoice === optIdx;
                      const isCorrectOpt = q.correctIndex === optIdx;

                      let optColor = 'text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700';
                      if (isCorrectOpt) {
                        optColor = 'text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 font-bold';
                      } else if (isSelectedOpt && !isCorrect) {
                        optColor = 'text-rose-900 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 line-through font-semibold';
                      }

                      return (
                        <div key={optIdx} className={`p-2.5 rounded-xl border text-xs flex items-center justify-between font-medium ${optColor}`}>
                          <span>{String.fromCharCode(65 + optIdx)}. {opt}</span>
                          {isCorrectOpt && <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 font-bold" />}
                          {isSelectedOpt && !isCorrect && <X className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 font-bold" />}
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed border border-slate-200 dark:border-slate-700 font-medium">
                    <span className="font-bold text-slate-900 dark:text-white block mb-1">Explanation:</span>
                    {q.explanation}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};
