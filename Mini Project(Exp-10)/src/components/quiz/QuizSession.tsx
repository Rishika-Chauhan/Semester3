import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Lightbulb, 
  ArrowRight, 
  ArrowLeft, 
  Clock, 
  Check, 
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { QuizQuestion, QuizAttempt, SubjectId } from '../../types';
import { useStudyMate } from '../../context/StudyMateContext';

interface QuizSessionProps {
  questions: QuizQuestion[];
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'University';
  subjectId: SubjectId;
  onFinishQuiz: (attempt: QuizAttempt) => void;
  onCancel: () => void;
}

export const QuizSession: React.FC<QuizSessionProps> = ({
  questions,
  topic,
  difficulty,
  subjectId,
  onFinishQuiz,
  onCancel,
}) => {
  const { subjects } = useStudyMate();
  const currentSubject = subjects.find(s => s.id === subjectId);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [questionId: string]: number }>({});
  const [showHint, setShowHint] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsElapsed(s => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const currentQ = questions[currentIndex];
  const isSelected = selectedAnswers[currentQ?.id] !== undefined;
  const userChoice = selectedAnswers[currentQ?.id];

  const handleSelectOption = (idx: number) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [currentQ.id]: idx
    }));
    setShowExplanation(true);
  };

  const handleNext = () => {
    setShowHint(false);
    setShowExplanation(false);
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      handleSubmitQuiz();
    }
  };

  const handleSubmitQuiz = () => {
    let correctCount = 0;
    const strongTopicsMap: { [topic: string]: number } = {};
    const weakTopicsMap: { [topic: string]: number } = {};

    questions.forEach(q => {
      const uAns = selectedAnswers[q.id];
      const tag = q.topicTag || topic;
      if (uAns === q.correctIndex) {
        correctCount += 1;
        strongTopicsMap[tag] = (strongTopicsMap[tag] || 0) + 1;
      } else {
        weakTopicsMap[tag] = (weakTopicsMap[tag] || 0) + 1;
      }
    });

    const percentage = Math.round((correctCount / questions.length) * 100);

    const strongAreas = Object.keys(strongTopicsMap);
    const weakAreas = Object.keys(weakTopicsMap);

    let recommendation = 'Great job! Keep practicing flashcards to maintain your streak.';
    if (percentage < 60) {
      recommendation = `⚠️ Your accuracy on ${topic} is below 60%. Recommended: Review key definitions and practice 5 flashcards on ${weakAreas[0] || topic}.`;
    } else if (weakAreas.length > 0) {
      recommendation = `Solid score! Review ${weakAreas.join(', ')} to achieve 100% mastery.`;
    }

    const attempt: QuizAttempt = {
      id: `quiz-attempt-${Date.now()}`,
      subjectId,
      topic,
      difficulty,
      questions,
      userAnswers: selectedAnswers,
      score: correctCount,
      totalQuestions: questions.length,
      percentage,
      completedAt: new Date().toISOString(),
      timeSpentSeconds: secondsElapsed,
      diagnostics: {
        strongAreas: strongAreas.length > 0 ? strongAreas : [topic],
        weakAreas,
        recommendation
      }
    };

    onFinishQuiz(attempt);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (!currentQ) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12 transition-colors duration-200">
      
      {/* Top Status Bar */}
      <div className="flex items-center justify-between glass-panel rounded-2xl p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-xl">{currentSubject?.icon || '📚'}</span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">{currentSubject?.name || 'Quiz'}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                {difficulty}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Topic: {topic}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-mono font-bold text-slate-700 dark:text-slate-200">
            <Clock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>{formatTime(secondsElapsed)}</span>
          </div>

          <button
            onClick={onCancel}
            className="text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
          >
            Quit Quiz
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
          <span>Question {currentIndex + 1} of {questions.length}</span>
          <span>{Math.round(((currentIndex + 1) / questions.length) * 100)}% Completed</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div 
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md">
        
        <div className="space-y-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Q{currentIndex + 1} · {currentQ.topicTag || topic}
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
            {currentQ.question}
          </h2>
        </div>

        {/* Options */}
        <div className="space-y-3">
          {currentQ.options.map((option, idx) => {
            const isPicked = userChoice === idx;
            const isCorrect = currentQ.correctIndex === idx;

            let optionStyle = 'border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500 text-slate-800 dark:text-slate-200';

            if (isSelected) {
              if (isCorrect) {
                optionStyle = 'border-emerald-400 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 shadow-sm font-bold';
              } else if (isPicked) {
                optionStyle = 'border-rose-400 dark:border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 font-bold';
              } else {
                optionStyle = 'border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 text-slate-400 dark:text-slate-600 opacity-60';
              }
            }

            return (
              <button
                key={idx}
                onClick={() => !isSelected && handleSelectOption(idx)}
                disabled={isSelected}
                className={`w-full flex items-center justify-between p-4 rounded-2xl border text-left text-sm transition-all ${optionStyle}`}
              >
                <div className="flex items-center gap-3.5">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-black ${
                    isSelected && isCorrect
                      ? 'bg-emerald-600 text-white'
                      : isSelected && isPicked
                      ? 'bg-rose-600 text-white'
                      : 'bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 shadow-sm'
                  }`}>
                    {String.fromCharCode(65 + idx)}
                  </div>
                  <span className="leading-relaxed font-medium">{option}</span>
                </div>

                {isSelected && isCorrect && (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                )}
                {isSelected && isPicked && !isCorrect && (
                  <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Hint toggle */}
        {!isSelected && currentQ.hint && (
          <div className="pt-2">
            {!showHint ? (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 font-bold"
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>Need a hint?</span>
              </button>
            ) : (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold uppercase tracking-wider text-[10px] block mb-0.5 text-amber-800 dark:text-amber-300">Hint:</span>
                  <span className="font-medium">{currentQ.hint}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Explanation Card */}
        {isSelected && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                Detailed Explanation
              </span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-sans font-medium">
              {currentQ.explanation}
            </p>
          </div>
        )}

      </div>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={() => {
            if (currentIndex > 0) {
              setCurrentIndex(currentIndex - 1);
              setShowExplanation(false);
              setShowHint(false);
            }
          }}
          disabled={currentIndex === 0}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Previous</span>
        </button>

        <button
          onClick={handleNext}
          disabled={!isSelected}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-white shadow-lg shadow-emerald-600/25 transition-all"
        >
          <span>{currentIndex === questions.length - 1 ? 'Finish & See Score' : 'Next Question'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

    </div>
  );
};
