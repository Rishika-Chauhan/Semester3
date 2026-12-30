import { AchievementBadge, DailyQuest, ShopPerk, LeaderboardUser } from '../types';

export interface LevelInfo {
  level: number;
  title: string;
  icon: string;
  color: string;
  tierCode: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
  progressPercentage: number;
  xpRemaining: number;
}

export const LEVEL_TIERS: Array<{ level: number; title: string; minXp: number; icon: string; color: string; tierCode: string }> = [
  { level: 1, title: 'Freshman Explorer', minXp: 0, icon: '🌱', color: 'from-slate-500 to-emerald-500', tierCode: 'NOV' },
  { level: 2, title: 'Knowledge Seeker', minXp: 250, icon: '🔍', color: 'from-emerald-500 to-teal-500', tierCode: 'APP' },
  { level: 3, title: 'Concept Crafter', minXp: 600, icon: '🛠️', color: 'from-teal-500 to-cyan-500', tierCode: 'JR' },
  { level: 4, title: 'Sprint Scholar', minXp: 1200, icon: '⚡', color: 'from-blue-500 to-indigo-500', tierCode: 'MID' },
  { level: 5, title: 'Academic Prodigy', minXp: 2000, icon: '🧠', color: 'from-indigo-500 to-purple-500', tierCode: 'SR' },
  { level: 6, title: 'Master of Invariants', minXp: 3200, icon: '🏛️', color: 'from-purple-500 to-pink-500', tierCode: 'EXP' },
  { level: 7, title: 'Dean\'s List Legend', minXp: 5000, icon: '👑', color: 'from-amber-500 to-orange-500', tierCode: 'MTR' },
  { level: 8, title: 'GenAmigo Grandmaster', minXp: 8000, icon: '🌌', color: 'from-rose-500 via-purple-600 to-cyan-500', tierCode: 'GM' },
];

export function getLevelInfo(totalXp: number): LevelInfo {
  let currentTier = LEVEL_TIERS[0];
  let nextTier = LEVEL_TIERS[1];

  for (let i = LEVEL_TIERS.length - 1; i >= 0; i--) {
    if (totalXp >= LEVEL_TIERS[i].minXp) {
      currentTier = LEVEL_TIERS[i];
      nextTier = LEVEL_TIERS[i + 1] || { ...currentTier, minXp: currentTier.minXp + 3000, tierCode: 'MAX' };
      break;
    }
  }

  const range = nextTier.minXp - currentTier.minXp;
  const gainedInLevel = Math.max(0, totalXp - currentTier.minXp);
  const progressPercent = Math.min(100, Math.round((gainedInLevel / Math.max(1, range)) * 100));
  const xpRemaining = Math.max(0, nextTier.minXp - totalXp);

  return {
    level: currentTier.level,
    title: currentTier.title,
    icon: currentTier.icon,
    color: currentTier.color,
    tierCode: currentTier.tierCode,
    currentLevelXp: totalXp,
    nextLevelXp: nextTier.minXp,
    progressPercent,
    progressPercentage: progressPercent,
    xpRemaining
  };
}

export const MASTER_ACHIEVEMENTS: AchievementBadge[] = [
  {
    id: 'fast-learner',
    title: 'Flashcard Blitz',
    description: 'Review 25 flashcards with spaced repetition.',
    category: 'habits',
    tier: 'bronze',
    icon: '⚡',
    progress: 25,
    maxProgress: 25,
    unlocked: true,
    unlockedAt: '2 days ago',
    xpReward: 100,
    gemReward: 20
  },
  {
    id: 'memory-titan',
    title: 'Memory Invariant',
    description: 'Review 100 flashcards across any subject.',
    category: 'habits',
    tier: 'gold',
    icon: '🎴',
    progress: 48,
    maxProgress: 100,
    unlocked: false,
    xpReward: 300,
    gemReward: 60
  },
  {
    id: 'quiz-ace',
    title: 'Quiz Sharpshooter',
    description: 'Achieve a 100% score on any Smart Quiz.',
    category: 'mastery',
    tier: 'gold',
    icon: '🎯',
    progress: 1,
    maxProgress: 1,
    unlocked: true,
    unlockedAt: 'Yesterday',
    xpReward: 250,
    gemReward: 50
  },
  {
    id: 'rag-scholar',
    title: 'Syllabus Transformer',
    description: 'Upload & chunk 3 or more lecture notes or PDFs.',
    category: 'explorer',
    tier: 'silver',
    icon: '📄',
    progress: 3,
    maxProgress: 3,
    unlocked: true,
    unlockedAt: 'Today',
    xpReward: 200,
    gemReward: 40
  },
  {
    id: 'socratic-scholar',
    title: 'Socratic Dialogue',
    description: 'Ask the AI Tutor 10 grounded concept questions.',
    category: 'habits',
    tier: 'silver',
    icon: '🤖',
    progress: 7,
    maxProgress: 10,
    unlocked: false,
    xpReward: 150,
    gemReward: 30
  },
  {
    id: 'video-buff',
    title: 'Visual Thinker',
    description: 'Watch 3 recommended YouTube academic video lessons.',
    category: 'explorer',
    tier: 'bronze',
    icon: '🎬',
    progress: 2,
    maxProgress: 3,
    unlocked: false,
    xpReward: 120,
    gemReward: 25
  },
  {
    id: 'streak-hero',
    title: 'Streak Flame Master',
    description: 'Maintain a consecutive 7-day study streak.',
    category: 'habits',
    tier: 'diamond',
    icon: '🔥',
    progress: 4,
    maxProgress: 7,
    unlocked: false,
    xpReward: 500,
    gemReward: 100
  },
  {
    id: 'exam-valedictorian',
    title: 'Dean\'s Honor Roll',
    description: 'Score Grade A or A+ on a full University Mock Exam.',
    category: 'exam',
    tier: 'legendary',
    icon: '🏛️',
    progress: 1,
    maxProgress: 1,
    unlocked: false,
    xpReward: 600,
    gemReward: 150
  },
  {
    id: 'note-artisan',
    title: 'Live Note Artisan',
    description: 'Edit and re-index a study note with personal insights.',
    category: 'explorer',
    tier: 'bronze',
    icon: '✍️',
    progress: 1,
    maxProgress: 1,
    unlocked: true,
    unlockedAt: 'Just now',
    xpReward: 100,
    gemReward: 20
  }
];

export const DEFAULT_DAILY_QUESTS: DailyQuest[] = [
  {
    id: 'quest-flashcards',
    title: 'Flashcard Power Drill',
    description: 'Review 8 flashcards using spaced repetition.',
    current: 4,
    target: 8,
    xpReward: 40,
    gemReward: 15,
    isCompleted: false,
    completed: false,
    isClaimed: false,
    claimed: false,
    icon: '🎴',
    actionType: 'flashcard'
  },
  {
    id: 'quest-quiz',
    title: 'Concept Check Quiz',
    description: 'Complete 1 multiple-choice Smart Quiz.',
    current: 1,
    target: 1,
    xpReward: 50,
    gemReward: 20,
    isCompleted: true,
    completed: true,
    isClaimed: false,
    claimed: false,
    icon: '📝',
    actionType: 'quiz'
  },
  {
    id: 'quest-chat',
    title: 'AI Socratic Inquiry',
    description: 'Ask the AI Tutor 2 conceptual questions.',
    current: 1,
    target: 2,
    xpReward: 30,
    gemReward: 10,
    isCompleted: false,
    completed: false,
    isClaimed: false,
    claimed: false,
    icon: '🤖',
    actionType: 'chat'
  },
  {
    id: 'quest-video',
    title: 'Visual Masterclass',
    description: 'Watch 1 recommended YouTube video lesson.',
    current: 0,
    target: 1,
    xpReward: 40,
    gemReward: 15,
    isCompleted: false,
    completed: false,
    isClaimed: false,
    claimed: false,
    icon: '🎬',
    actionType: 'video'
  }
];

export const SHOP_PERKS: ShopPerk[] = [
  // 1. Themes
  {
    id: 'theme-cyberpunk',
    name: 'Cyberpunk Neon',
    description: 'Vibrant neon cyan, violet and electric magenta aesthetic with futuristic glows.',
    category: 'theme',
    type: 'theme',
    value: 'cyberpunk',
    priceGems: 150,
    costGems: 150,
    icon: '🌆',
    color: 'from-fuchsia-600 via-purple-600 to-cyan-500',
    isOwned: false,
    previewData: 'cyberpunk'
  },
  {
    id: 'theme-solar',
    name: 'Solar Flare',
    description: 'Warm golden amber, sunset orange, and energized study room palette.',
    category: 'theme',
    type: 'theme',
    value: 'solar',
    priceGems: 150,
    costGems: 150,
    icon: '☀️',
    color: 'from-amber-500 via-orange-500 to-rose-500',
    isOwned: false,
    previewData: 'solar'
  },
  {
    id: 'theme-emerald',
    name: 'Emerald Oasis',
    description: 'Deep forest pine, mint greens, and calming low-stress study ambiance.',
    category: 'theme',
    type: 'theme',
    value: 'emerald',
    priceGems: 150,
    costGems: 150,
    icon: '🌿',
    color: 'from-emerald-500 via-teal-600 to-cyan-600',
    isOwned: false,
    previewData: 'emerald'
  },
  {
    id: 'theme-obsidian',
    name: 'Midnight Obsidian',
    description: 'True OLED pitch-black dark mode with sleek titanium accents for late night focus.',
    category: 'theme',
    type: 'theme',
    value: 'midnight',
    priceGems: 200,
    costGems: 200,
    icon: '🌑',
    color: 'from-slate-900 via-zinc-900 to-black',
    isOwned: false,
    previewData: 'midnight'
  },

  // 2. Avatar Frames
  {
    id: 'frame-golden-halo',
    name: 'Golden Scholar Halo',
    description: 'Radiant animated golden aura encircling your profile avatar.',
    category: 'avatar_frame',
    type: 'frame',
    value: 'golden-halo',
    priceGems: 120,
    costGems: 120,
    icon: '✨',
    color: 'from-amber-400 to-yellow-300',
    isOwned: false,
    previewData: 'golden-halo'
  },
  {
    id: 'frame-quantum-visor',
    name: 'Quantum AI Visor',
    description: 'Futuristic holographic cyber-visor frame for high-yield students.',
    category: 'avatar_frame',
    type: 'frame',
    value: 'quantum-visor',
    priceGems: 180,
    costGems: 180,
    icon: '🥽',
    color: 'from-cyan-400 to-blue-500',
    isOwned: false,
    previewData: 'quantum-visor'
  },
  {
    id: 'frame-master-robe',
    name: 'Grandmaster Laurel',
    description: 'Prestigious crystalline diamond laurel wreath for academic champions.',
    category: 'avatar_frame',
    type: 'frame',
    value: 'master-laurel',
    priceGems: 250,
    costGems: 250,
    icon: '👑',
    color: 'from-purple-400 via-pink-400 to-indigo-400',
    isOwned: false,
    previewData: 'master-laurel'
  },

  // 3. Utility & Boosters
  {
    id: 'perk-streak-shield',
    name: 'Streak Freeze Shield',
    description: 'Automatically preserves your study streak if you miss a day of studying.',
    category: 'booster',
    type: 'shield',
    value: 'shield',
    priceGems: 80,
    costGems: 80,
    icon: '🛡️',
    color: 'from-sky-500 to-blue-600',
    isOwned: true
  },
  {
    id: 'perk-certificate',
    name: 'Verified Study Certificate',
    description: 'Download an official academic mastery certificate signed by AI StudyMate.',
    category: 'certificate',
    type: 'certificate',
    value: 'certificate',
    priceGems: 100,
    costGems: 100,
    icon: '📜',
    color: 'from-indigo-600 to-purple-600',
    isOwned: false
  }
];

export const CAMPUS_LEADERBOARD: LeaderboardUser[] = [
  {
    id: 'usr-aarav',
    rank: 1,
    name: 'Aarav Sharma',
    university: 'IIT Bombay • CS',
    xp: 6420,
    level: 7,
    levelTitle: 'Dean\'s List Legend',
    streakDays: 19,
    avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Aarav&backgroundColor=b6e3f4,c0aede'
  },
  {
    id: 'usr-elena',
    rank: 2,
    name: 'Elena Rostova',
    university: 'MIT • EECS',
    xp: 5890,
    level: 7,
    levelTitle: 'Dean\'s List Legend',
    streakDays: 14,
    avatar: 'https://api.dicebear.com/7.x/lorelei/svg?seed=Elena&backgroundColor=ffd5dc,ffdfbf'
  },
  {
    id: 'usr-rishika',
    rank: 3,
    name: 'Rishika Chauhan (You)',
    university: 'Stanford / IIT Delhi',
    xp: 1450,
    level: 4,
    levelTitle: 'Sprint Scholar',
    streakDays: 4,
    avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Rishika&backgroundColor=ffd5dc,b6e3f4,c0aede,d1d4f9,ffdfbf',
    isCurrentUser: true
  },
  {
    id: 'usr-marcus',
    rank: 4,
    name: 'Marcus Chen',
    university: 'UC Berkeley • EECS',
    xp: 1320,
    level: 4,
    levelTitle: 'Sprint Scholar',
    streakDays: 8,
    avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Marcus&backgroundColor=d1d4f9,b6e3f4'
  },
  {
    id: 'usr-priya',
    rank: 5,
    name: 'Priya Patel',
    university: 'NUS • Computing',
    xp: 1180,
    level: 3,
    levelTitle: 'Concept Crafter',
    streakDays: 6,
    avatar: 'https://api.dicebear.com/7.x/lorelei/svg?seed=Priya&backgroundColor=ffd5dc,c0aede'
  },
  {
    id: 'usr-liam',
    rank: 6,
    name: 'Liam O\'Connor',
    university: 'Oxford • Mathematics',
    xp: 940,
    level: 3,
    levelTitle: 'Concept Crafter',
    streakDays: 5,
    avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Liam&backgroundColor=ffdfbf,b6e3f4'
  }
];

/**
 * Web Audio API synthesizer for celebratory chimes without external audio dependencies.
 */
export function playRewardChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';

    osc1.frequency.setValueAtTime(523.25, now); // C5
    osc1.frequency.setValueAtTime(659.25, now + 0.08); // E5
    osc1.frequency.setValueAtTime(783.99, now + 0.16); // G5
    osc1.frequency.setValueAtTime(1046.50, now + 0.24); // C6

    osc2.frequency.setValueAtTime(261.63, now); // C4
    osc2.frequency.setValueAtTime(329.63, now + 0.08);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.6);
    osc2.stop(now + 0.6);
  } catch (e) {
    // Audio contexts might be blocked until first user interaction
  }
}

export function playLevelUpFanfare() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      gain.gain.setValueAtTime(0.15, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.4);
    });
  } catch (e) {}
}
