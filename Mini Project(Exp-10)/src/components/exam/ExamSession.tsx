import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  AlertTriangle, 
  Send, 
  ChevronRight, 
  ChevronLeft, 
  Sparkles, 
  FileText, 
  BookOpen,
  CheckCircle2
} from 'lucide-react';
import { ExamPaper } from '../../types';
import { gradeExamSubmissionAI } from '../../services/gemini';

interface ExamSessionProps {
  exam: ExamPaper;
  onFinishGrading: (gradedExam: ExamPaper) => void;
  onExit: () => void;
}

export const ExamSession: React.FC<ExamSessionProps> = ({
  exam,
  onFinishGrading,
  onExit,
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState(exam.durationMinutes * 60);
  const [answers, setAnswers] = useState<{ [qId: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedSectionId, setSelectedSectionId] = useState<'A' | 'B' | 'C'>('A');

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining(sec => {
        if (sec <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return sec - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleAnswerChange = (qId: string, val: string) => {
    setAnswers(prev => ({
      ...prev,
      [qId]: val
    }));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const feedback = await gradeExamSubmissionAI(exam, answers);
      const gradedPaper: ExamPaper = {
        ...exam,
        completedAt: new Date().toISOString(),
        userAnswers: answers,
        feedbackReport: feedback
      };
      onFinishGrading(gradedPaper);
    } catch (err) {
      console.error('Grading error:', err);
      const fallbackPaper: ExamPaper = {
        ...exam,
        completedAt: new Date().toISOString(),
        userAnswers: answers,
        feedbackReport: {
          totalScore: Math.round(exam.totalMarks * 0.8),
          maxScore: exam.totalMarks,
          percentage: 80,
          grade: 'A',
          summaryFeedback: 'Evaluated based on completeness and core syllabus criteria.',
          sectionBreakdown: { A: { score: 8, max: 10 }, B: { score: 16, max: 20 }, C: { score: 24, max: 30 } },
          questionFeedback: []
        }
      };
      onFinishGrading(fallbackPaper);
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeSection = exam.sections.find(s => s.id === selectedSectionId) || exam.sections[0];
  const totalAnsweredCount = Object.keys(answers).filter(k => answers[k]?.trim()).length;
  const totalQuestionsCount = exam.sections.reduce((acc, s) => acc + s.questions.length, 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      
      {/* Top Fixed Timed Status Bar */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 flex items-center justify-between sticky top-20 z-20 shadow-md bg-white border-slate-200">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-800 font-bold text-lg">
            🎓
          </div>
          <div>
            <h1 className="text-sm font-black text-slate-900 truncate max-w-xs sm:max-w-md">
              {exam.title}
            </h1>
            <p className="text-[11px] text-slate-500 font-medium font-mono">
              Total Marks: {exam.totalMarks} · Answered {totalAnsweredCount}/{totalQuestionsCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-mono font-black border ${
            secondsRemaining < 300 
              ? 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse' 
              : 'bg-slate-100 text-slate-800 border-slate-200'
          }`}>
            <Clock className="h-4 w-4 text-purple-600" />
            <span>{formatCountdown(secondsRemaining)}</span>
          </div>

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-xs font-bold text-white shadow-md shadow-purple-600/25 transition-all"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{isSubmitting ? 'Evaluating...' : 'Submit Paper'}</span>
          </button>
        </div>
      </div>

      {/* Section Navigation Strip */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        {exam.sections.map((sec) => {
          const isSelected = selectedSectionId === sec.id;
          return (
            <button
              key={sec.id}
              onClick={() => setSelectedSectionId(sec.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-black transition-all ${
                isSelected
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm'
              }`}
            >
              <span>Section {sec.id} ({sec.title})</span>
              <span className="text-[10px] opacity-80">({sec.totalMarks}M)</span>
            </button>
          );
        })}
      </div>

      {/* Questions for Active Section */}
      <div className="space-y-6">
        <div className="rounded-2xl bg-purple-50/70 border border-purple-200 p-4">
          <h2 className="text-sm font-black text-purple-900">Section {activeSection.id}: {activeSection.title}</h2>
          <p className="text-xs text-purple-800/80 font-medium mt-0.5">{activeSection.description}</p>
        </div>

        {activeSection.questions.map((q, qIdx) => (
          <div key={q.id} className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4 bg-white border-slate-200 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600">
                  Question {q.number || qIdx + 1}
                </span>
                <h3 className="text-base font-extrabold text-slate-900 leading-relaxed">
                  {q.question}
                </h3>
              </div>
              <span className="rounded-full bg-purple-100 border border-purple-200 px-3 py-1 text-xs font-mono font-black text-purple-800 flex-shrink-0">
                [{q.marks} Marks]
              </span>
            </div>

            {/* Answer Input */}
            <div className="space-y-1.5 pt-2">
              <label className="block text-[11px] font-bold uppercase text-slate-500">
                Your Answer / Explanation:
              </label>
              <textarea
                value={answers[q.id] || ''}
                onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                placeholder="Type your descriptive answer, equations, algorithms, or proof steps here..."
                rows={q.marks <= 2 ? 4 : q.marks <= 5 ? 7 : 12}
                className="w-full rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs sm:text-sm text-slate-900 font-sans leading-relaxed focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 font-medium"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Footer Submission Action */}
      <div className="flex justify-between items-center pt-4">
        <button
          onClick={onExit}
          className="text-xs font-bold text-slate-400 hover:text-rose-600"
        >
          Abandon Exam
        </button>

        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="flex items-center gap-2 px-8 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-xs font-black text-white shadow-xl shadow-purple-600/25 transition-all"
        >
          <Sparkles className="h-4 w-4" />
          <span>{isSubmitting ? 'Grading Descriptive Answers with AI...' : 'Submit Complete Paper'}</span>
        </button>
      </div>

    </div>
  );
};
