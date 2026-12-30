import React from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  Bot, 
  BrainCircuit, 
  Layers, 
  BarChart3, 
  CalendarCheck, 
  GraduationCap, 
  Sparkles,
  BookOpen, 
  LogOut, 
  Crown, 
  Film, 
  Trophy,
  Trash2 
} from 'lucide-react';
import { useStudyMate, NavTab } from '../../context/StudyMateContext';

export const Sidebar: React.FC = () => {
  const { 
    currentUser,
    currentTier,
    logout,
    setIsProfileModalOpen,
    activeTab, 
    setActiveTab, 
    subjects, 
    selectedSubjectId, 
    setSelectedSubjectId,
    deleteSubject,
    flashcards,
    documents,
    stats
  } = useStudyMate();

  const dueCardsCount = flashcards.filter(c => {
    if (!c.nextReviewDate) return true;
    return new Date(c.nextReviewDate) <= new Date();
  }).length;

  const claimableQuestsCount = (stats.dailyQuests || []).filter(q => q.completed && !q.claimed).length;

  const navSections = [
    {
      heading: 'Core Hub',
      items: [
        { id: 'dashboard' as NavTab, label: 'Home Dashboard', icon: LayoutDashboard, color: 'text-indigo-600 dark:text-indigo-400' },
        { id: 'documents' as NavTab, label: 'My Notes & PDFs', icon: FileText, badge: documents.length > 0 ? documents.length : undefined, color: 'text-cyan-600 dark:text-cyan-400' },
        { id: 'chat' as NavTab, label: 'AI Tutor Chat', icon: Bot, color: 'text-purple-600 dark:text-purple-400' },
        { id: 'videos' as NavTab, label: 'YouTube Video Hub', icon: Film, badge: 'HOT', color: 'text-red-600 dark:text-red-400' },
      ]
    },
    {
      heading: 'Practice & Mastery',
      items: [
        { id: 'quiz' as NavTab, label: 'Smart Quiz', icon: BrainCircuit, color: 'text-emerald-600 dark:text-emerald-400' },
        { id: 'flashcards' as NavTab, label: 'AI Flashcards (SM-2)', icon: Layers, badge: dueCardsCount > 0 ? `${dueCardsCount} due` : undefined, color: 'text-amber-600 dark:text-amber-400' },
        { id: 'exam' as NavTab, label: 'University Exam Mode', icon: GraduationCap, badge: 'PRO', color: 'text-purple-600 dark:text-purple-400' },
        { id: 'explainer' as NavTab, label: 'Explain It Better', icon: Sparkles, color: 'text-pink-600 dark:text-pink-400' },
      ]
    },
    {
      heading: 'Progress & Rewards',
      items: [
        { 
          id: 'rewards' as NavTab, 
          label: 'Rewards & Quests', 
          icon: Trophy, 
          badge: claimableQuestsCount > 0 ? `${claimableQuestsCount} CLAIM` : `${stats.gems || 0} 💎`, 
          color: 'text-amber-500 dark:text-amber-400' 
        },
        { id: 'packs' as NavTab, label: 'Curated Study Packs', icon: BookOpen, color: 'text-blue-500 dark:text-blue-400' },
        { id: 'planner' as NavTab, label: 'AI Study Planner', icon: CalendarCheck, color: 'text-rose-600 dark:text-rose-400' },
        { id: 'analytics' as NavTab, label: 'Learning Analytics', icon: BarChart3, color: 'text-teal-600 dark:text-teal-400' },
        { id: 'pricing' as NavTab, label: 'Upgrade & Plans', icon: Crown, badge: currentTier.toUpperCase(), color: 'text-amber-600 dark:text-amber-400' },
      ]
    }
  ];

  return (
    <aside className="w-64 flex-shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 p-4 flex flex-col justify-between hidden md:flex min-h-[calc(100vh-4rem)] shadow-2xs transition-colors duration-200 overflow-y-auto">
      
      <div className="space-y-5">
        {navSections.map((section, idx) => (
          <div key={idx} className="space-y-1">
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
              {section.heading}
            </p>
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <Icon className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : item.color}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0 ${
                      typeof item.badge === 'string' && item.badge.includes('CLAIM')
                        ? 'bg-amber-400 text-slate-950 font-black animate-pulse'
                        : typeof item.badge === 'string' && item.badge.includes('due')
                        ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                        : item.badge === 'HOT'
                        ? 'bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-300 font-extrabold'
                        : item.badge === 'PRO'
                        ? 'bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}

        {/* Active Subjects Section */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-1">
          <div className="flex items-center justify-between px-3 mb-1">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Your Subjects
            </p>
            <span className="text-[10px] font-semibold text-slate-400">{subjects.length} total</span>
          </div>

          <button
            onClick={() => setSelectedSubjectId(null)}
            className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              selectedSubjectId === null
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span>🌐 All Coursework</span>
          </button>

          {subjects.map((sub) => {
            const isSelected = selectedSubjectId === sub.id;
            return (
              <div key={sub.id} className="group relative flex items-center">
                <button
                  onClick={() => setSelectedSubjectId(isSelected ? null : sub.id)}
                  className={`w-full flex items-center justify-between px-3 py-1.5 pr-8 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span>{sub.icon}</span>
                    <span className="truncate">{sub.name}</span>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono font-bold group-hover:opacity-0 transition-opacity">
                    {sub.progress}%
                  </span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm(`Are you sure you want to delete "${sub.name}"? This will also remove all its notes, flashcards, and quizzes.`)) {
                      deleteSubject(sub.id);
                    }
                  }}
                  className="absolute right-1.5 opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                  title={`Delete subject "${sub.name}"`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* User Footer Profile & Logout */}
      {currentUser && (
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 p-3 space-y-2">
          <div 
            onClick={() => setIsProfileModalOpen(true)}
            className="flex items-center gap-2.5 cursor-pointer hover:opacity-80 transition-opacity"
          >
            <img
              src={currentUser.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.email}`}
              alt={currentUser.name}
              className="h-8 w-8 rounded-xl object-cover border border-indigo-400/60 flex-shrink-0"
            />
            <div className="flex-1 truncate">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block truncate leading-tight">
                {currentUser.name}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate block leading-tight">
                {currentUser.university}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-bold transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      )}

    </aside>
  );
};
