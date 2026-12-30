import React, { useState } from 'react';
import { 
  X, 
  User, 
  Mail, 
  School, 
  BookOpen, 
  Calendar, 
  Check, 
  LogOut, 
  Sparkles,
  ShieldCheck,
  Flame,
  Award,
  Shuffle,
  Smile
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';

const CARTOON_AVATARS = [
  { 
    id: 'adventurer-rishika', 
    name: 'Adventurer Girl', 
    url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Rishika&backgroundColor=ffd5dc,b6e3f4,c0aede,d1d4f9,ffdfbf' 
  },
  { 
    id: 'lorelei-aria', 
    name: 'Anime Scholar', 
    url: 'https://api.dicebear.com/7.x/lorelei/svg?seed=Aria&backgroundColor=ffd5dc,b6e3f4,c0aede,d1d4f9' 
  },
  { 
    id: 'bottts-genamigo', 
    name: 'AI Robo Pal', 
    url: 'https://api.dicebear.com/7.x/bottts/svg?seed=GenAmigo&backgroundColor=c0aede,b6e3f4' 
  },
  { 
    id: 'adventurer-alex', 
    name: 'Explorer Boy', 
    url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Alex&backgroundColor=b6e3f4,c0aede,d1d4f9' 
  },
  { 
    id: 'micah-maya', 
    name: 'Creative Peep', 
    url: 'https://api.dicebear.com/7.x/micah/svg?seed=Maya&backgroundColor=b6e3f4,ffd5dc' 
  },
  { 
    id: 'notionist-sophia', 
    name: 'Notionist Student', 
    url: 'https://api.dicebear.com/7.x/notionists/svg?seed=Sophia&backgroundColor=ffd5dc,b6e3f4' 
  },
  { 
    id: 'adventurer-felix', 
    name: 'Speed Scholar', 
    url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Felix&backgroundColor=ffdfbf,ffd5dc' 
  },
  { 
    id: 'fun-emoji-star', 
    name: 'Happy Star', 
    url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=StarStudent&backgroundColor=ffdfbf,ffd5dc' 
  }
];

export const ProfileModal: React.FC = () => {
  const { 
    currentUser, 
    updateProfile, 
    logout, 
    isProfileModalOpen, 
    setIsProfileModalOpen, 
    stats 
  } = useStudyMate();

  const [name, setName] = useState(currentUser?.name || '');
  const [university, setUniversity] = useState(currentUser?.university || '');
  const [major, setMajor] = useState(currentUser?.major || '');
  const [semester, setSemester] = useState(currentUser?.semester || 'Semester 5');
  const [avatar, setAvatar] = useState(
    currentUser?.avatar?.includes('unsplash.com') 
      ? CARTOON_AVATARS[0].url 
      : (currentUser?.avatar || CARTOON_AVATARS[0].url)
  );
  const [saved, setSaved] = useState(false);

  // Sync state when currentUser changes
  React.useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setUniversity(currentUser.university);
      setMajor(currentUser.major);
      setSemester(currentUser.semester || 'Semester 5');
      setAvatar(
        currentUser.avatar?.includes('unsplash.com') 
          ? CARTOON_AVATARS[0].url 
          : (currentUser.avatar || CARTOON_AVATARS[0].url)
      );
    }
  }, [currentUser]);

  if (!isProfileModalOpen || !currentUser) return null;

  const handleRandomizeAvatar = () => {
    const randomSeed = Math.random().toString(36).substring(2, 8);
    const styles = ['adventurer', 'lorelei', 'bottts', 'notionists', 'micah', 'fun-emoji'];
    const chosenStyle = styles[Math.floor(Math.random() * styles.length)];
    const newAvatarUrl = `https://api.dicebear.com/7.x/${chosenStyle}/svg?seed=${randomSeed}&backgroundColor=ffd5dc,b6e3f4,c0aede,d1d4f9,ffdfbf`;
    setAvatar(newAvatarUrl);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name,
      university,
      major,
      semester,
      avatar
    });
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setIsProfileModalOpen(false);
    }, 1000);
  };

  const handleLogout = () => {
    setIsProfileModalOpen(false);
    logout();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in font-sans">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-2xl space-y-5 text-slate-900 dark:text-slate-100 max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={() => setIsProfileModalOpen(false)}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header with Cartoon Avatar & Badge */}
        <div className="flex items-center gap-4">
          <div className="relative flex-shrink-0">
            <div className="w-18 h-18 rounded-2xl p-1 bg-gradient-to-tr from-violet-400 via-pink-400 to-amber-300 shadow-md">
              <img
                src={avatar}
                alt={name || 'Student'}
                className="w-full h-full rounded-xl object-cover bg-white dark:bg-slate-800"
              />
            </div>
            <span className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 flex items-center justify-center text-[10px] text-white">
              ✓
            </span>
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-black truncate">{name || 'Student'}</h3>
              <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                Student Verified
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">{currentUser.email}</p>
            <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold truncate">{university || currentUser.university}</p>
          </div>
        </div>

        {/* Cartoon Avatar Picker Section */}
        <div className="space-y-2.5 p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-slate-800/60 border border-indigo-100 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950 dark:text-indigo-200">
              <Smile className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Choose Cartoon Avatar</span>
            </div>
            <button
              type="button"
              onClick={handleRandomizeAvatar}
              className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 px-2 py-1 rounded-lg hover:bg-white/80 dark:hover:bg-slate-700 transition-all cursor-pointer"
            >
              <Shuffle className="h-3 w-3" />
              <span>Randomize</span>
            </button>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {CARTOON_AVATARS.map((item) => {
              const isSelected = avatar === item.url;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAvatar(item.url)}
                  title={item.name}
                  className={`relative p-1 rounded-xl transition-all duration-150 cursor-pointer ${
                    isSelected 
                      ? 'ring-2 ring-indigo-600 dark:ring-indigo-400 bg-white dark:bg-slate-900 shadow-md scale-105' 
                      : 'hover:scale-105 bg-white/60 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-700/60 hover:bg-white dark:hover:bg-slate-900'
                  }`}
                >
                  <img 
                    src={item.url} 
                    alt={item.name} 
                    className="w-full aspect-square rounded-lg object-cover" 
                  />
                  {isSelected && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 text-white rounded-full flex items-center justify-center text-[9px] shadow-xs">
                      ✓
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mini Stats Banner */}
        <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-center">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Streak</span>
            <span className="text-sm font-black text-amber-500 flex items-center justify-center gap-1">
              <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              {stats.streakDays} Days
            </span>
          </div>
          <div className="space-y-0.5 border-x border-slate-200 dark:border-slate-700">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Study Time</span>
            <span className="text-sm font-black text-indigo-500">
              {stats.totalStudyMinutes} mins
            </span>
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Reviewed</span>
            <span className="text-sm font-black text-emerald-500">
              {stats.totalCardsReviewed} cards
            </span>
          </div>
        </div>

        {/* Profile Edit Form */}
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              University / Institute
            </label>
            <input
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              className="w-full rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Major / Degree
              </label>
              <input
                type="text"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className="w-full rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Current Semester
              </label>
              <input
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Log Out</span>
            </button>

            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
            >
              {saved ? (
                <>
                  <Check className="h-4 w-4 text-emerald-300" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
