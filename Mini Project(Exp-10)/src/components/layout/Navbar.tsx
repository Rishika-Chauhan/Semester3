import React, { useState } from 'react';
import {
  Sparkles,
  Search,
  Upload,
  Flame,
  Settings,
  ChevronRight,
  Sun,
  Moon,
  Gem
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { BrandLogo } from './BrandLogo';

export const Navbar: React.FC = () => {
  const {
    currentUser,
    setIsProfileModalOpen,
    globalSearch,
    setGlobalSearch,
    openVideoLesson,
    stats,
    setIsUploadModalOpen,
    setIsSettingsModalOpen,
    setActiveTab,
    settings,
    updateSettings
  } = useStudyMate();

  const [searchFocused, setSearchFocused] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (globalSearch.trim()) {
      setActiveTab('chat');
    }
  };

  const handleWatchVideos = (e: React.MouseEvent) => {
    e.preventDefault();
    if (globalSearch.trim()) {
      openVideoLesson(globalSearch.trim());
    } else {
      setActiveTab('videos');
    }
  };

  const toggleTheme = () => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: nextTheme });
  };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-xs transition-colors duration-200">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">

        {/* Left: Brand Logo */}
        <div
          className="flex items-center cursor-pointer group flex-shrink-0"
          onClick={() => setActiveTab('dashboard')}
        >
          <BrandLogo size="md" showBadge />
        </div>

        {/* Center: Clean Universal Search Bar */}
        <div className="flex-1 max-w-lg mx-6 hidden md:block">
          <form onSubmit={handleSearchSubmit} className="relative">
            <div className={`relative flex items-center rounded-xl transition-all duration-200 ${searchFocused
                ? 'bg-white dark:bg-slate-800 ring-2 ring-indigo-500/30 border-indigo-500 shadow-sm'
                : 'bg-slate-100/80 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80'
              }`}>
              <Search className="ml-3.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder="Search notes, topics, or ask AI tutor..."
                className="w-full bg-transparent px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
              />
              {globalSearch ? (
                <div className="mr-2 flex items-center gap-1 flex-shrink-0">
                  <button
                    type="button"
                    onClick={handleWatchVideos}
                    className="px-2 py-1 rounded-md bg-red-600 hover:bg-red-500 text-[11px] font-bold text-white transition-colors"
                  >
                    Videos
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-0.5 px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-[11px] font-bold text-white transition-colors"
                  >
                    <span>Ask</span>
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="mr-3 hidden lg:flex items-center gap-1 text-[10px] font-mono font-semibold text-slate-400 dark:text-slate-500 bg-slate-200/60 dark:bg-slate-700/60 px-1.5 py-0.5 rounded">
                  <span>⌘K</span>
                </div>
              )}
            </div>
          </form>
        </div>

        {/* Right: Consolidated Motivation Pill, Upload CTA & Settings */}
        <div className="flex items-center gap-3">

          {/* Unified Rewards & Motivation Pill */}
          <button
            onClick={() => setActiveTab('rewards')}
            className="flex items-center gap-2 rounded-xl border border-indigo-200/90 dark:border-indigo-800/80 bg-gradient-to-r from-indigo-50/70 via-purple-50/70 to-amber-50/70 dark:from-indigo-950/50 dark:via-purple-950/50 dark:to-amber-950/50 px-3 py-1.5 text-xs font-bold hover:border-indigo-400 dark:hover:border-indigo-500 transition-all hover:scale-102 cursor-pointer shadow-2xs"
            title="Open Rewards Hub (Quests, Badges, Perks)"
          >
            <div className="flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              <span>Lvl {stats.level || 4}</span>
            </div>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <div className="flex items-center gap-1 text-cyan-700 dark:text-cyan-300">
              <Gem className="h-3.5 w-3.5 text-cyan-500" />
              <span>{stats.gems || 0}</span>
            </div>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
            <div className="hidden sm:flex items-center gap-1 text-orange-600 dark:text-orange-400">
              <Flame className="h-3.5 w-3.5 fill-current" />
              <span>{stats.streakDays || 1}d</span>
            </div>
          </button>

          {/* Primary Action: Upload Notes */}
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm shadow-indigo-600/30 transition-all hover:scale-102 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Upload Notes</span>
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
            title={`Switch to ${settings.theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {settings.theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-600" />
            )}
          </button>

          {/* Settings Modal */}
          <button
            onClick={() => setIsSettingsModalOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
            title="Settings & Gemini API"
          >
            <Settings className="h-4 w-4" />
          </button>

          {/* Profile Avatar */}
          {currentUser && (
            <button
              onClick={() => setIsProfileModalOpen(true)}
              className="flex items-center gap-2 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-400 transition-all cursor-pointer group"
              title={`Profile: ${currentUser.name}`}
            >
              <img
                src={currentUser.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.email}`}
                alt={currentUser.name}
                className="h-8 w-8 rounded-lg object-cover group-hover:scale-105 transition-transform"
              />
            </button>
          )}

        </div>

      </div>
    </header>
  );
};
