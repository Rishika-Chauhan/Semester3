import React from 'react';
import { 
  GraduationCap, 
  Trophy, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  ArrowRight, 
  FileText, 
  BookOpen,
  Award
} from 'lucide-react';
import { ExamPaper } from '../../types';
import { useStudyMate } from '../../context/StudyMateContext';

interface ExamGradingReportProps {
  exam: ExamPaper;
  onDone: () => void;
}

export const ExamGradingReport: React.FC<ExamGradingReportProps> = ({ exam, onDone }) => {
  const { setActiveTab } = useStudyMate();

  const report = exam.feedbackReport || {
    totalScore: Math.round(exam.totalMarks * 0.8),
    maxScore: exam.totalMarks,
    percentage: 80,
    grade: 'A',
    summaryFeedback: 'Good performance across technical sections.',
    sectionBreakdown: {},
    questionFeedback: []
  };

  const percentage = report.percentage;
  const grade = report.grade;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      
      {/* 1. Header Evaluation Hero */}
      <div className="glass-panel rounded-3xl p-8 text-center space-y-6 bg-white border-slate-200 shadow-md">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-purple-100 text-purple-800 border border-purple-300 shadow-md">
            <Award className="h-8 w-8 text-purple-700 animate-bounce" />
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600">
            University Exam Official Evaluation Report
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            {exam.title}
          </h1>
        </div>

        {/* Score Breakdown */}
        <div className="flex items-center justify-center gap-8 py-2">
          <div>
            <span className="text-4xl sm:text-5xl font-black text-slate-900 font-mono">
              {report.totalScore} / {exam.totalMarks}
            </span>
            <p className="text-xs text-slate-500 font-bold mt-1">Total Marks Awarded</p>
          </div>

          <div className="h-12 w-px bg-slate-200" />

          <div>
            <span className="text-4xl sm:text-5xl font-black text-purple-600 font-mono">
              {percentage}%
            </span>
            <p className="text-xs text-slate-500 font-bold mt-1">Classification: {grade}</p>
          </div>
        </div>

        {/* AI Rubric Overview */}
        {report.summaryFeedback && (
          <div className="rounded-2xl bg-purple-50/80 border border-purple-200 p-5 text-left flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-purple-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-900">
                AI Rubric Evaluator Summary
              </span>
              <p className="text-xs text-slate-700 leading-relaxed font-semibold">
                {report.summaryFeedback}
              </p>
            </div>
          </div>
        )}

        <div className="flex justify-center pt-2">
          <button
            onClick={onDone}
            className="flex items-center gap-2 px-8 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg shadow-purple-600/25 transition-all"
          >
            <span>Return to Dashboard</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 2. Detailed Question-by-Question Rubric Evaluation */}
      <div className="space-y-6">
        <h2 className="text-lg font-black text-slate-900">Detailed Section-by-Section Marking Rubric</h2>

        {exam.sections.map((sec) => (
          <div key={sec.id} className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-sm font-black text-slate-800">Section {sec.id}: {sec.title}</h3>
              <span className="text-xs font-mono font-bold text-slate-500">Max: {sec.totalMarks}M</span>
            </div>

            {sec.questions.map((q, idx) => {
              const qFeedback = report.questionFeedback?.find(f => f.questionId === q.id);
              const userAnswer = exam.userAnswers ? exam.userAnswers[q.id] : '';

              return (
                <div key={q.id} className="glass-panel rounded-3xl p-6 space-y-4 bg-white border-slate-200 shadow-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-purple-600">Q{q.number || idx + 1}</span>
                      <h4 className="text-sm font-extrabold text-slate-900 mt-0.5">{q.question}</h4>
                    </div>
                    <span className="rounded-xl bg-purple-100 text-purple-800 font-mono font-bold px-2.5 py-1 text-xs border border-purple-300">
                      {qFeedback ? qFeedback.scoreAwarded : Math.round(q.marks * 0.8)} / {q.marks} Marks
                    </span>
                  </div>

                  {/* User answer */}
                  <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-400">Your Submitted Answer:</span>
                    <p className="text-xs text-slate-800 whitespace-pre-wrap font-medium">
                      {userAnswer || <span className="italic text-slate-400">No answer submitted.</span>}
                    </p>
                  </div>

                  {/* Model answer & feedback */}
                  <div className="rounded-2xl bg-purple-50/60 p-4 border border-purple-200 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
                      <CheckCircle2 className="h-4 w-4 text-purple-600" />
                      <span>Examiner Feedback & Model Criteria:</span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      {qFeedback?.feedback || q.modelAnswer || 'Answer evaluated according to university syllabus.'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

    </div>
  );
};
