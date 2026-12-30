import React, { useState } from 'react';
import { 
  CalendarCheck, 
  Sparkles, 
  Clock, 
  CheckCircle2, 
  Circle, 
  BookOpen, 
  Layers, 
  BrainCircuit, 
  GraduationCap, 
  ArrowRight,
  Flame
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { StudyPlan, StudyTask } from '../../types';
import { generateStudyPlan } from '../../services/gemini';

export const StudyPlannerView: React.FC = () => {
  const { studyPlans, saveStudyPlan, subjects, selectedSubjectId } = useStudyMate();

  const [examName, setExamName] = useState('Operating Systems Midterms');
  const [daysLeft, setDaysLeft] = useState(7);
  const [hoursPerDay, setHoursPerDay] = useState(3);
  const [skillLevel, setSkillLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [isGenerating, setIsGenerating] = useState(false);

  const currentPlan = studyPlans[0];

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);

    try {
      const activeSub = subjects.find(s => s.id === selectedSubjectId) || subjects[0];
      const plan = await generateStudyPlan(
        examName,
        daysLeft,
        hoursPerDay,
        activeSub?.name || 'Computer Science Engineering',
        skillLevel
      );

      saveStudyPlan(plan);
    } catch (err) {
      console.error('Plan generation failed:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleTask = (dayIndex: number, taskId: string) => {
    if (!currentPlan) return;
    const updatedDays = currentPlan.days.map((day, dIdx) => {
      if (dIdx === dayIndex) {
        const updatedTasks = day.tasks.map(t => {
          if (t.id === taskId) {
            return { ...t, completed: !t.completed };
          }
          return t;
        });
        return { ...day, tasks: updatedTasks };
      }
      return day;
    });

    const updatedPlan: StudyPlan = {
      ...currentPlan,
      days: updatedDays
    };

    saveStudyPlan(updatedPlan);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12 transition-colors duration-200">
      
      {/* Header & Inputs */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800 text-2xl shadow-sm">
              🎯
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">AI Exam Countdown Planner</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Generate an optimized day-by-day timetable tailored to your exam schedule</p>
            </div>
          </div>
        </div>

        {/* Generator Form */}
        <form onSubmit={handleCreatePlan} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
              Target Exam
            </label>
            <input
              type="text"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              placeholder="e.g. OS Midterms"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
              Days Left
            </label>
            <input
              type="number"
              min="1"
              max="60"
              value={daysLeft}
              onChange={(e) => setDaysLeft(Number(e.target.value))}
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
              Daily Study Hours
            </label>
            <input
              type="number"
              min="1"
              max="12"
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(Number(e.target.value))}
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={isGenerating}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 p-2.5 text-xs font-bold text-white shadow-md shadow-rose-600/20 transition-all"
            >
              <Sparkles className="h-4 w-4" />
              <span>{isGenerating ? 'Building Plan...' : 'Generate Timetable'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Timetable Schedule Display */}
      {currentPlan && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">{currentPlan.examName}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">{currentPlan.daysLeft} Days Countdown · {currentPlan.dailyHours}h Daily Budget</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentPlan.days.map((day, dIdx) => (
              <div key={dIdx} className="glass-panel rounded-3xl p-6 space-y-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 text-xs font-black">
                      D{day.dayNumber}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{day.title}</h3>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-slate-400 dark:text-slate-500">
                    {day.tasks.filter(t => t.completed).length}/{day.tasks.length} Done
                  </span>
                </div>

                <div className="space-y-2">
                  {day.tasks.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => toggleTask(dIdx, task.id)}
                      className={`flex items-start gap-3 p-3 rounded-2xl border transition-all cursor-pointer ${
                        task.completed
                          ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 line-through opacity-70'
                          : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-rose-300 dark:hover:border-rose-500 shadow-sm'
                      }`}
                    >
                      <button className="mt-0.5">
                        {task.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="h-4 w-4 text-slate-300 dark:text-slate-600 hover:text-rose-600 dark:hover:text-rose-400" />
                        )}
                      </button>
                      <div className="space-y-0.5 flex-1">
                        <span className="text-xs font-bold block">{task.title}</span>
                        <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 font-semibold">
                          <span className="uppercase font-mono">{task.type}</span>
                          <span>·</span>
                          <span>{task.durationMinutes} mins</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
