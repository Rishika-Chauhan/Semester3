import React, { useState } from 'react';
import { useStudyMate } from '../../context/StudyMateContext';
import { 
  getLevelInfo, 
  MASTER_ACHIEVEMENTS, 
  SHOP_PERKS, 
  CAMPUS_LEADERBOARD 
} from '../../services/rewards';
import { BadgeTier, ShopPerk } from '../../types';
import { 
  Trophy, 
  Sparkles, 
  Flame, 
  Shield, 
  Gem, 
  CheckCircle2, 
  Lock, 
  Crown, 
  Award, 
  Zap, 
  BookOpen, 
  HelpCircle, 
  Video, 
  Upload, 
  Palette, 
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Star,
  Check,
  Sparkle,
  Layers,
  ArrowRight
} from 'lucide-react';

type RewardsTab = 'quests' | 'badges' | 'shop' | 'leaderboard';

export const RewardsHub: React.FC = () => {
  const { 
    stats, 
    currentUser, 
    claimQuestReward, 
    purchasePerk, 
    equipTheme, 
    equipFrame,
    setActiveTab, 
    setIsQuizModalOpen, 
    setIsFlashcardModalOpen,
    setIsUploadModalOpen,
    openVideoLesson
  } = useStudyMate();

  const [activeSubTab, setActiveSubTab] = useState<RewardsTab>('quests');
  const [selectedBadgeFilter, setSelectedBadgeFilter] = useState<'all' | 'habits' | 'quiz' | 'exam' | 'explorer'>('all');
  const [shopCategoryFilter, setShopCategoryFilter] = useState<'all' | 'theme' | 'frame' | 'shield' | 'certificate'>('all');
  const [shopFeedbackMessage, setShopFeedbackMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  const levelInfo = getLevelInfo(stats.xp || 0);
  const unlockedBadges = new Set(stats.unlockedBadgeIds || []);
  const unlockedPerks = new Set(stats.unlockedPerkIds || []);

  const handlePurchase = (perk: ShopPerk) => {
    const res = purchasePerk(perk.id);
    setShopFeedbackMessage({
      text: res.message,
      isError: !res.success
    });
    setTimeout(() => {
      setShopFeedbackMessage(null);
    }, 4000);
  };

  const getTierBadgeStyle = (tier: BadgeTier) => {
    switch (tier) {
      case 'bronze':
        return 'bg-amber-900/30 text-amber-400 border-amber-700/50';
      case 'silver':
        return 'bg-slate-700/40 text-slate-300 border-slate-500/50';
      case 'gold':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50';
      case 'legendary':
        return 'bg-purple-900/40 text-purple-300 border-purple-500/50 shadow-sm shadow-purple-500/20';
    }
  };

  const filteredBadges = MASTER_ACHIEVEMENTS.filter(b => {
    if (selectedBadgeFilter === 'all') return true;
    return b.category === selectedBadgeFilter;
  });

  const filteredPerks = SHOP_PERKS.filter(p => {
    if (shopCategoryFilter === 'all') return true;
    return p.type === shopCategoryFilter;
  });

  const unlockedBadgesCount = MASTER_ACHIEVEMENTS.filter(b => unlockedBadges.has(b.id)).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-fade-in">
      {/* Top Banner / Motivation Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-purple-950 border border-indigo-500/30 shadow-2xl p-6 sm:p-8 text-white">
        {/* Ambient background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-pink-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          {/* Level & Title */}
          <div className="flex items-center gap-5">
            <div className="relative flex-shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-600 p-1 shadow-lg shadow-amber-500/25 flex items-center justify-center">
                <div className="w-full h-full rounded-xl bg-slate-900/90 flex flex-col items-center justify-center text-center p-1">
                  <Crown className="w-6 h-6 text-amber-400 mb-0.5" />
                  <span className="text-xl sm:text-2xl font-black text-white leading-none">
                    L{levelInfo.level}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-amber-400/90 tracking-wider mt-0.5">
                    Tier
                  </span>
                </div>
              </div>
              <div className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-indigo-600 border border-indigo-300 text-[10px] font-black text-white uppercase tracking-wider shadow">
                {levelInfo.tierCode}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Level {levelInfo.level} Scholar
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-400/40">
                  {stats.league || 'Diamond League'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {levelInfo.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-md">
                Earn Study XP by reviewing flashcards, completing quizzes, uploading lecture notes, and watching curated videos.
              </p>
            </div>
          </div>

          {/* Quick Metrics (Gems, Streaks, Shields) */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Gems */}
            <div className="flex-1 lg:flex-none flex items-center gap-3 px-4 py-3 bg-slate-800/80 border border-cyan-500/30 rounded-2xl backdrop-blur-sm shadow-md">
              <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                <Gem className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-400">Study Gems</div>
                <div className="text-lg font-black text-cyan-300">{stats.gems || 0} 💎</div>
              </div>
            </div>

            {/* Streak */}
            <div className="flex-1 lg:flex-none flex items-center gap-3 px-4 py-3 bg-slate-800/80 border border-orange-500/30 rounded-2xl backdrop-blur-sm shadow-md">
              <div className="w-10 h-10 rounded-xl bg-orange-950/80 border border-orange-500/40 flex items-center justify-center text-orange-400">
                <Flame className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-400">Daily Streak</div>
                <div className="text-lg font-black text-orange-400">{stats.streakDays || 1} Days 🔥</div>
              </div>
            </div>

            {/* Streak Shield */}
            <div className="flex-1 lg:flex-none flex items-center gap-3 px-4 py-3 bg-slate-800/80 border border-emerald-500/30 rounded-2xl backdrop-blur-sm shadow-md">
              <div className="w-10 h-10 rounded-xl bg-emerald-950/80 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-400">Streak Shield</div>
                <div className="text-lg font-black text-emerald-400">
                  {stats.streakShields && stats.streakShields > 0 ? `${stats.streakShields} Active` : '0 Active'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Level XP Progress Bar */}
        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs sm:text-sm font-semibold mb-2">
            <span className="text-slate-300 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-400" /> Current Level Progress
            </span>
            <span className="text-amber-300 font-bold">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP ({levelInfo.progressPercentage}%)
            </span>
          </div>
          <div className="w-full h-3.5 bg-slate-950/80 rounded-full overflow-hidden p-0.5 border border-indigo-500/30">
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-400 rounded-full transition-all duration-700 shadow-sm"
              style={{ width: `${Math.max(4, levelInfo.progressPercentage)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5 font-medium">
            <span>Total Earned: {stats.xp || 0} Lifetime XP</span>
            <span>Next Rank: Level {levelInfo.level + 1} ({levelInfo.nextLevelXp - levelInfo.currentLevelXp} XP to go)</span>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveSubTab('quests')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer ${
            activeSubTab === 'quests'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Daily Quests</span>
          {stats.dailyQuests && stats.dailyQuests.filter(q => q.completed && !q.claimed).length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black animate-pulse">
              {stats.dailyQuests.filter(q => q.completed && !q.claimed).length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('badges')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer ${
            activeSubTab === 'badges'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Achievements ({unlockedBadgesCount}/{MASTER_ACHIEVEMENTS.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('shop')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer ${
            activeSubTab === 'shop'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Gem className="w-4 h-4 text-cyan-400" />
          <span>Rewards Vault</span>
        </button>

        <button
          onClick={() => setActiveSubTab('leaderboard')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer ${
            activeSubTab === 'leaderboard'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Trophy className="w-4 h-4 text-amber-400" />
          <span>Campus Leaderboard</span>
        </button>
      </div>

      {/* SUB-TAB 1: DAILY QUESTS */}
      {activeSubTab === 'quests' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" /> Daily Student Study Quests
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Complete daily micro-goals to build consistent study habits and earn bonus Gems & XP.
              </p>
            </div>
            <div className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 self-start sm:self-auto">
              ⏱️ Resets in 6 hours (Midnight)
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(stats.dailyQuests || []).map((quest) => {
              const progressPct = Math.round((quest.current / quest.target) * 100);
              return (
                <div
                  key={quest.id}
                  className={`p-5 rounded-2xl border transition-all ${
                    quest.claimed
                      ? 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-80'
                      : quest.completed
                      ? 'bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-transparent border-indigo-500/40 shadow-md'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-2xl flex-shrink-0">
                        {quest.icon}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white text-base">
                          {quest.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {quest.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                        +{quest.xpReward} XP
                      </span>
                      <span className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 flex items-center gap-1">
                        <Gem className="w-3 h-3" /> +{quest.gemReward}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1.5 mb-4">
                    <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                      <span>Progress</span>
                      <span>{quest.current} / {quest.target}</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          quest.completed
                            ? 'bg-emerald-500'
                            : 'bg-gradient-to-r from-indigo-500 to-purple-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(5, progressPct))}%` }}
                      />
                    </div>
                  </div>

                  {/* Action button */}
                  {quest.claimed ? (
                    <button
                      disabled
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 font-bold text-xs flex items-center justify-center gap-2 cursor-default"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span>Reward Claimed</span>
                    </button>
                  ) : quest.completed ? (
                    <button
                      onClick={() => claimQuestReward(quest.id)}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 hover:scale-101 active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Claim +{quest.xpReward} XP & +{quest.gemReward} Gems 💎</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        if (quest.id === 'quest-flashcards') setIsFlashcardModalOpen(true);
                        else if (quest.id === 'quest-quiz') setIsQuizModalOpen(true);
                        else if (quest.id === 'quest-doc-upload') setIsUploadModalOpen(true);
                        else if (quest.id === 'quest-chat-query') setActiveTab('chat');
                        else if (quest.id === 'quest-video-lesson') openVideoLesson('Process Scheduling');
                      }}
                      className="w-full py-2 px-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <span>Start Task</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ACHIEVEMENTS & BADGES */}
      {activeSubTab === 'badges' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" /> Academic Achievement Badges
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Unlock prestige badges as you master subjects, hit revision streaks, and conquer exams.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
              {(['all', 'habits', 'quiz', 'exam', 'explorer'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedBadgeFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                    selectedBadgeFilter === cat
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat === 'all' ? 'All Badges' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Badges Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBadges.map((badge) => {
              const isUnlocked = unlockedBadges.has(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`relative p-5 rounded-2xl border transition-all ${
                    isUnlocked
                      ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md'
                      : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-60 grayscale hover:grayscale-0 hover:opacity-90'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="relative">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 border border-slate-300 dark:border-slate-600 flex items-center justify-center text-3xl shadow-inner flex-shrink-0">
                        {badge.icon}
                      </div>
                      {!isUnlocked && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center border border-slate-600 shadow">
                          <Lock className="w-3 h-3" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${getTierBadgeStyle(badge.tier)}`}>
                          {badge.tier}
                        </span>
                        {isUnlocked && (
                          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Unlocked
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-slate-900 dark:text-white text-base truncate">
                        {badge.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {badge.description}
                      </p>

                      <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800/80">
                        <span className="text-slate-400 font-medium">Reward</span>
                        <div className="flex items-center gap-2 font-bold">
                          <span className="text-indigo-600 dark:text-indigo-400">+{badge.xpReward} XP</span>
                          <span className="text-cyan-600 dark:text-cyan-400 flex items-center gap-0.5">
                            <Gem className="w-3 h-3" /> +{badge.gemReward}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: REWARDS VAULT (SHOP) */}
      {activeSubTab === 'shop' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Gem className="w-5 h-5 text-cyan-400" /> Perks & Rewards Vault
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Spend your hard-earned Study Gems on UI themes, prestige avatar frames, and streak safeguards.
              </p>
            </div>

            {/* Gems balance pill */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300 font-bold text-sm shadow-sm self-start sm:self-auto">
              <Gem className="w-4 h-4 text-cyan-500" />
              <span>Wallet: {stats.gems || 0} Gems</span>
            </div>
          </div>

          {/* Feedback message */}
          {shopFeedbackMessage && (
            <div className={`p-4 rounded-2xl text-sm font-semibold flex items-center gap-2 animate-slide-up ${
              shopFeedbackMessage.isError 
                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
            }`}>
              {shopFeedbackMessage.isError ? <Lock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{shopFeedbackMessage.text}</span>
            </div>
          )}

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
            {(['all', 'theme', 'frame', 'shield', 'certificate'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setShopCategoryFilter(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                  shopCategoryFilter === cat
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat === 'all' ? 'All Items' : cat === 'theme' ? 'App Themes 🎨' : cat === 'frame' ? 'Avatar Frames 🖼️' : cat === 'shield' ? 'Safeguards 🛡️' : 'Certificates 📜'}
              </button>
            ))}
          </div>

          {/* Perks Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPerks.map((perk) => {
              const isOwned = unlockedPerks.has(perk.id);
              const isEquippedTheme = stats.equippedTheme === perk.value;
              const isEquippedFrame = stats.equippedFrame === perk.value;
              const canAfford = (stats.gems || 0) >= perk.priceGems;

              return (
                <div
                  key={perk.id}
                  className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                    isEquippedTheme || isEquippedFrame
                      ? 'bg-indigo-50/50 dark:bg-indigo-950/30 border-indigo-400 shadow-md ring-2 ring-indigo-500/20'
                      : isOwned
                      ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-cyan-400/50'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-2xl flex-shrink-0 shadow-inner">
                        {perk.icon}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-cyan-600 dark:text-cyan-400 px-2.5 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/70 border border-cyan-300 dark:border-cyan-800 flex items-center gap-1">
                          <Gem className="w-3.5 h-3.5" /> {perk.priceGems}
                        </span>
                      </div>
                    </div>

                    <h3 className="font-bold text-slate-900 dark:text-white text-base">
                      {perk.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      {perk.description}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {perk.type === 'theme' ? (
                      isOwned ? (
                        isEquippedTheme ? (
                          <button
                            disabled
                            className="w-full py-2 px-4 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-default"
                          >
                            <Check className="w-4 h-4" /> Equipped
                          </button>
                        ) : (
                          <button
                            onClick={() => equipTheme(perk.value || perk.id)}
                            className="w-full py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors cursor-pointer"
                          >
                            Equip Theme
                          </button>
                        )
                      ) : (
                        <button
                          onClick={() => handlePurchase(perk)}
                          disabled={!canAfford}
                          className={`w-full py-2 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                            canAfford
                              ? 'bg-cyan-600 hover:bg-cyan-700 text-white cursor-pointer shadow-sm shadow-cyan-600/30'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <Gem className="w-3.5 h-3.5" /> Unlock with {perk.priceGems} Gems
                        </button>
                      )
                    ) : perk.type === 'frame' ? (
                      isOwned ? (
                        isEquippedFrame ? (
                          <button
                            disabled
                            className="w-full py-2 px-4 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-default"
                          >
                            <Check className="w-4 h-4" /> Active Frame
                          </button>
                        ) : (
                          <button
                            onClick={() => equipFrame(perk.value || perk.id)}
                            className="w-full py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors cursor-pointer"
                          >
                            Equip Frame
                          </button>
                        )
                      ) : (
                        <button
                          onClick={() => handlePurchase(perk)}
                          disabled={!canAfford}
                          className={`w-full py-2 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                            canAfford
                              ? 'bg-cyan-600 hover:bg-cyan-700 text-white cursor-pointer shadow-sm shadow-cyan-600/30'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <Gem className="w-3.5 h-3.5" /> Unlock with {perk.priceGems} Gems
                        </button>
                      )
                    ) : (
                      <button
                        onClick={() => handlePurchase(perk)}
                        disabled={!canAfford}
                        className={`w-full py-2 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                          canAfford
                            ? 'bg-cyan-600 hover:bg-cyan-700 text-white cursor-pointer shadow-sm shadow-cyan-600/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <Gem className="w-3.5 h-3.5" /> Buy for {perk.priceGems} Gems
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: CAMPUS & GLOBAL LEADERBOARD */}
      {activeSubTab === 'leaderboard' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" /> University Study Cohort Leaderboard
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Top student scholars in the {stats.league || 'Diamond League'} this week. Resets every Sunday.
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-bold text-xs">
              <Crown className="w-4 h-4 text-amber-400" />
              <span>Top 3 Advance to Grandmaster Tier</span>
            </div>
          </div>

          {/* Leaderboard Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {CAMPUS_LEADERBOARD.map((user) => {
                const isUser = user.id === 'usr-rishika';
                return (
                  <div
                    key={user.id}
                    className={`flex items-center justify-between p-4 sm:px-6 transition-colors ${
                      isUser
                        ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-l-4 border-indigo-600 font-medium'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      {/* Rank number or medal */}
                      <div className="w-8 text-center flex-shrink-0">
                        {user.rank === 1 ? (
                          <span className="text-2xl">🥇</span>
                        ) : user.rank === 2 ? (
                          <span className="text-2xl">🥈</span>
                        ) : user.rank === 3 ? (
                          <span className="text-2xl">🥉</span>
                        ) : (
                          <span className="text-sm font-black text-slate-400">#{user.rank}</span>
                        )}
                      </div>

                      {/* Avatar */}
                      <div className="relative">
                        <img
                          src={user.avatar}
                          alt={user.name}
                          className={`w-11 h-11 rounded-full object-cover border-2 ${
                            user.rank === 1 ? 'border-amber-400 shadow-md shadow-amber-400/20' : 'border-slate-300 dark:border-slate-700'
                          }`}
                        />
                        {user.rank === 1 && (
                          <div className="absolute -top-1.5 -right-1 text-xs">👑</div>
                        )}
                      </div>

                      {/* Name & University */}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                            {user.name}
                          </span>
                          {isUser && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-black uppercase">
                              You
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {user.university} • Lvl {user.level}
                        </p>
                      </div>
                    </div>

                    {/* Streak & XP */}
                    <div className="flex items-center gap-4 sm:gap-8">
                      <div className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-orange-500">
                        <Flame className="w-4 h-4" />
                        <span>{user.streakDays}d</span>
                      </div>

                      <div className="text-right">
                        <div className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">
                          {user.xp.toLocaleString()} XP
                        </div>
                        <div className="text-[11px] text-slate-400 font-medium">
                          +{Math.round(user.xp * 0.12)} this week
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
