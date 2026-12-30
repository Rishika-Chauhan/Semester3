import React from 'react';
import { useStudyMate } from '../../context/StudyMateContext';
import { Trophy, Sparkles, Gem, ArrowRight, Award, Crown, CheckCircle2 } from 'lucide-react';

export const LevelUpModal: React.FC = () => {
  const { levelUpCelebration, dismissLevelUp, triggerConfetti } = useStudyMate();

  if (!levelUpCelebration) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div 
        className="relative w-full max-w-md bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 border-2 border-amber-400/50 rounded-3xl p-6 sm:p-8 text-white shadow-2xl text-center overflow-hidden"
        style={{
          boxShadow: '0 0 50px -10px rgba(245, 158, 11, 0.4), 0 20px 25px -5px rgba(0, 0, 0, 0.5)'
        }}
      >
        {/* Background glow beams */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 right-0 w-48 h-48 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />

        {/* Level badge hero */}
        <div className="relative mx-auto w-24 h-24 sm:w-28 sm:h-28 mb-4">
          <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-600 animate-spin-slow opacity-75 blur-md" />
          <div className="relative w-full h-full rounded-full bg-gradient-to-b from-amber-400 via-amber-500 to-yellow-600 flex flex-col items-center justify-center border-4 border-amber-200 shadow-xl">
            <Crown className="w-8 h-8 text-amber-950 mb-0.5" />
            <span className="text-2xl sm:text-3xl font-black text-amber-950 tracking-tight">
              LVL {levelUpCelebration.level}
            </span>
          </div>
        </div>

        {/* Celebration Title */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5" /> Level Up Celebration!
        </div>

        <h2 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-amber-200 mb-1">
          {levelUpCelebration.title}
        </h2>
        <p className="text-sm text-slate-300 mb-6 font-medium">
          Outstanding study dedication! Your academic mastery level has risen.
        </p>

        {/* Unlocked rewards list */}
        <div className="bg-slate-800/80 border border-indigo-500/30 rounded-2xl p-4 mb-6 text-left space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" /> Rewards & Benefits Unlocked
          </div>
          {levelUpCelebration.unlockedRewards.map((reward, i) => (
            <div key={i} className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-200 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>{reward}</span>
            </div>
          ))}
        </div>

        {/* Action Button */}
        <button
          onClick={() => {
            triggerConfetti();
            dismissLevelUp();
          }}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 font-black text-base shadow-lg shadow-amber-500/30 hover:shadow-amber-500/50 hover:scale-102 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Claim Rewards & Continue</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
