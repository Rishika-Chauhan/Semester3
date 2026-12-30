import React, { useState } from 'react';
import {
  Sparkles,
  GraduationCap,
  BookOpen,
  Layers,
  Lock,
  Mail,
  User,
  School,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldCheck,
  Zap,
  ChevronRight,
  Flame
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { BrandLogo } from '../layout/BrandLogo';

export const LoginPage: React.FC = () => {
  const { login, loginAsDemo } = useStudyMate();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('Computer Science & Engineering');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveEmail = email.trim() || 'student@university.edu';
    const effectiveName = name.trim() || (isSignUp ? 'New Student' : effectiveEmail.split('@')[0].replace(/[._]/g, ' '));
    setError('');
    login(effectiveEmail, effectiveName, university, major);
  };

  const featurePills = [
    { icon: '🧠', title: 'Grounded RAG AI Tutor', desc: 'Answers strictly from your uploaded PDFs & notes' },
    { icon: '🔍', title: 'Syllabus Gap Detector', desc: 'Identifies topics NOT covered in your lecture slides' },
    { icon: '⚡', title: 'Spaced Repetition (SM-2)', desc: 'AI flashcards scheduled automatically before exams' },
    { icon: '🎓', title: 'University Exam Simulator', desc: 'Section A, B & C mock tests with rubric AI grading' }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center relative overflow-hidden font-sans selection:bg-indigo-500 selection:text-white">

      {/* Dynamic Background Ambient Lighting */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-600/20 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-purple-600/20 blur-[150px] pointer-events-none" />
      <div className="absolute top-[40%] right-[30%] w-[350px] h-[350px] rounded-full bg-cyan-500/15 blur-[120px] pointer-events-none" />

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293710_1px,transparent_1px),linear-gradient(to_bottom,#1f293710_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      <div className="relative z-10 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col lg:flex-row items-center gap-8 lg:gap-16">

        {/* Left Side: Brand & Feature Showcase */}
        <div className="flex-1 space-y-8 text-left">

          {/* Logo & Badge */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-bold text-indigo-400 backdrop-blur-md shadow-inner">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400 animate-pulse" />
              <span>Next-Gen AI Study Companion for University Students</span>
            </div>

            <div className="group inline-flex">
              <BrandLogo
                size="lg"
                variant="dark"
                tagline="Upload. Understand. Practice. Master."
              />
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-300 font-medium leading-relaxed max-w-lg">
            Transform messy lecture notes, slides, and textbooks into personalized flashcard decks, gap-analyzed syllabi, diagnostic quizzes, and realistic mock exams.
          </p>

          {/* Feature Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {featurePills.map((f, i) => (
              <div
                key={i}
                className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-xl flex items-start gap-3 shadow-sm hover:border-indigo-500/40 transition-all group"
              >
                <span className="text-2xl flex-shrink-0 mt-0.5">{f.icon}</span>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-200 group-hover:text-indigo-300 transition-colors">
                    {f.title}
                  </h4>
                  <p className="text-[11px] text-slate-400 font-medium leading-snug">
                    {f.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Social Proof */}
          <div className="flex items-center gap-3 pt-2">
            <div className="flex -space-x-2">
              {['https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80',
                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80',
                'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80'
              ].map((src, idx) => (
                <img key={idx} src={src} alt="Student avatar" className="h-8 w-8 rounded-full border-2 border-slate-950 object-cover" />
              ))}
            </div>
            <div className="text-xs text-slate-400 font-medium">
              Joined by <strong className="text-white">5,000+ university students</strong> preparing for finals.
            </div>
          </div>

        </div>

        {/* Right Side: Auth Card */}
        <div className="w-full max-w-md">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 sm:p-8 backdrop-blur-2xl shadow-2xl space-y-6">

            {/* Header Tabs */}
            <div className="flex items-center p-1 rounded-2xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => { setIsSignUp(false); setError(''); }}
                className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all ${!isSignUp
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'text-slate-400 hover:text-white'
                  }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setIsSignUp(true); setError(''); }}
                className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all ${isSignUp
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'text-slate-400 hover:text-white'
                  }`}
              >
                Create Account
              </button>
            </div>

            {/* Title & Subtitle */}
            <div className="space-y-1 text-center">
              <h2 className="text-xl font-black text-white">
                {isSignUp ? 'Join GenAmigo AI' : 'Welcome Back, Student'}
              </h2>
              <p className="text-xs text-slate-400 font-medium">
                {isSignUp ? 'Enter your details to begin personalized AI studying' : 'Sign in to access your study plans, notes and flashcards'}
              </p>
            </div>

            {/* Error banner */}
            {error && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs font-semibold text-center">
                {error}
              </div>
            )}

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-4">

              {isSignUp && (
                <>
                  {/* Name */}
                  <div className="space-y-1.5 text-left">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-indigo-400" />
                      <span>Full Name</span>
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rishika Chauhan"
                      className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-semibold"
                    />
                  </div>

                  {/* University */}
                  <div className="space-y-1.5 text-left">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <School className="h-3.5 w-3.5 text-purple-400" />
                      <span>University / College</span>
                    </label>
                    <input
                      type="text"
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      placeholder="e.g. Stanford University / IIT"
                      className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-semibold"
                    />
                  </div>
                </>
              )}

              {/* Email */}
              <div className="space-y-1.5 text-left">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Student Email</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-semibold"
                />
              </div>

              {/* Password */}
              <div className="space-y-1.5 text-left">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-indigo-400" />
                  <span>Password</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-semibold pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-extrabold text-xs shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
              >
                <span>{isSignUp ? 'Create My Free Account' : 'Sign In to Study Hub'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

            </form>

            {/* Divider */}
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-800" />
              <span className="absolute bg-slate-900 px-3 text-[10px] uppercase tracking-wider font-bold text-slate-500">
                OR
              </span>
            </div>

            {/* Fast 1-Click Demo Login */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={loginAsDemo}
                className="w-full py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 hover:bg-emerald-900/40 text-emerald-300 font-bold text-xs shadow-md shadow-emerald-950/50 transition-all flex items-center justify-center gap-2 group"
              >
                <Zap className="h-3.5 w-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
                <span>⚡ Instant Student Demo Login (Rishika)</span>
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={loginAsDemo}
                  className="flex-1 py-2 rounded-xl border border-slate-800 bg-slate-950/80 hover:bg-slate-800 text-[11px] font-semibold text-slate-300 transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>🌐 Google SSO</span>
                </button>
                <button
                  type="button"
                  onClick={loginAsDemo}
                  className="flex-1 py-2 rounded-xl border border-slate-800 bg-slate-950/80 hover:bg-slate-800 text-[11px] font-semibold text-slate-300 transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>🐙 GitHub SSO</span>
                </button>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 font-medium text-center">
              By continuing, you agree to GenAmigo's Student Academic Terms and Privacy Policy.
            </p>

          </div>
        </div>

      </div>

    </div>
  );
};
