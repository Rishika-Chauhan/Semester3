import React, { useState } from 'react';
import { 
  Check, 
  X, 
  Sparkles, 
  Zap, 
  Crown, 
  ShieldCheck, 
  Users, 
  BookOpen, 
  BrainCircuit, 
  GraduationCap, 
  ArrowRight,
  HelpCircle,
  Clock,
  Star,
  Flame,
  Award
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { SUBSCRIPTION_PLANS } from '../../services/storage';
import { SubscriptionTier } from '../../types';

export const SubscriptionPacks: React.FC = () => {
  const { currentTier, upgradeSubscription, isPricingModalOpen, setIsPricingModalOpen } = useStudyMate();
  const [isAnnual, setIsAnnual] = useState(true);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const faqs = [
    {
      q: 'Which Google Gemini AI model powers each plan?',
      a: 'The Student Free Tier runs on Gemini 3.5 Flash Lite. Scholar Pro and Campus Packs run on the state-of-the-art Gemini 3.7 Flash for instant sub-second RAG citations. Mastery Elite unlocks deep-reasoning Gemini 2.5 Pro for mathematical derivations and code proofs.'
    },
    {
      q: 'Can I cancel or switch subscription plans anytime?',
      a: 'Yes, absolutely! You can upgrade, downgrade, or cancel your subscription at any time with zero lock-in contracts or cancellation fees.'
    },
    {
      q: 'How does the University Mock Exam Simulator work?',
      a: 'The Mock Exam simulator generates genuine university-format papers (Section A: 10m short questions, Section B: 20m medium problems, Section C: 30m deep analytical scenarios) and uses AI rubric grading with step-by-step mark distribution feedback.'
    },
    {
      q: 'Are university .edu emails eligible for special campus discounts?',
      a: 'Yes! Students signing up with an accredited .edu or university institute email automatically receive priority AI quota allocation and an extra 15% discount on annual plans.'
    }
  ];

  return (
    <div className="space-y-10 animate-fade-in font-sans pb-12 max-w-7xl mx-auto">
      
      {/* Header & Hero */}
      <div className="text-center space-y-4 max-w-3xl mx-auto pt-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-50 dark:bg-indigo-950/60 px-4 py-1 text-xs font-extrabold text-indigo-700 dark:text-indigo-300 shadow-sm">
          <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 animate-pulse" />
          <span>Flexible University Pricing • 4 Specialized Academic Packs</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
          Supercharge Your Grades with <span className="gradient-text">GenAmigo AI</span>
        </h1>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 font-medium">
          Choose the academic tier tailored to your study goals: from casual lecture reviews to high-intensity semester finals and FAANG placement prep.
        </p>

        {/* Monthly vs Annual Toggle */}
        <div className="pt-3 flex items-center justify-center gap-3">
          <span className={`text-xs font-bold ${!isAnnual ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
            Monthly Billing
          </span>

          <button
            type="button"
            onClick={() => setIsAnnual(!isAnnual)}
            className="relative h-7 w-14 rounded-full bg-indigo-600 p-1 transition-colors focus:outline-none shadow-inner"
          >
            <div
              className={`h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-200 ${
                isAnnual ? 'translate-x-7' : 'translate-x-0'
              }`}
            />
          </button>

          <span className={`text-xs font-bold flex items-center gap-1.5 ${isAnnual ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
            <span>Annual Billing</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold">
              Save 20%
            </span>
          </span>
        </div>
      </div>

      {/* 4 Subscription Packs Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = currentTier === plan.id;
          const displayPrice = isAnnual ? plan.annualPrice : plan.monthlyPrice;

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-3xl p-6 transition-all duration-200 ${
                plan.popular
                  ? 'border-2 border-indigo-500 bg-white dark:bg-slate-900 shadow-2xl shadow-indigo-500/15 scale-[1.02] xl:-translate-y-2'
                  : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-md hover:border-slate-400 dark:hover:border-slate-700'
              }`}
            >
              {/* Popular Badge */}
              {plan.badge && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-3.5 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-[10px] font-black uppercase tracking-wider shadow-md">
                  {plan.badge}
                </div>
              )}

              <div className="space-y-5">
                
                {/* Header */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{plan.icon}</span>
                    {isCurrent && (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        <span>Active Plan</span>
                      </span>
                    )}
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      {plan.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-snug mt-0.5">
                      {plan.subtitle}
                    </p>
                  </div>
                </div>

                {/* Price Display */}
                <div className="pt-2 pb-1 border-y border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                      ${displayPrice}
                    </span>
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      / month
                    </span>
                  </div>
                  {isAnnual && plan.monthlyPrice > 0 && (
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                      Billed annually ($ {displayPrice * 12} / yr)
                    </span>
                  )}
                </div>

                {/* Limits Snapshot */}
                <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold">
                  <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">Documents</span>
                    <span className="font-bold">{plan.documentLimit}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">AI Chat</span>
                    <span className="font-bold">{plan.chatQueriesLimit}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">Engine</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">{plan.geminiModel}</span>
                  </div>
                </div>

                {/* Highlight Features */}
                <div className="space-y-2 pt-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                    What's Included:
                  </span>
                  <div className="space-y-2">
                    {plan.highlightFeatures.map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        <Check className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        <span className="leading-snug">{feat}</span>
                      </div>
                    ))}
                    {plan.features.map((feat, idx) => (
                      <div key={`sub-${idx}`} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
                        <Check className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0 mt-0.5" />
                        <span className="leading-snug">{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Action Button */}
              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => upgradeSubscription(plan.id)}
                  disabled={isCurrent}
                  className={`w-full py-3 rounded-2xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 ${
                    isCurrent
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-default'
                      : plan.popular
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg shadow-indigo-600/30 hover:scale-[1.02]'
                      : 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 shadow-md hover:scale-[1.02]'
                  }`}
                >
                  <span>{isCurrent ? 'Current Plan Active' : plan.ctaLabel}</span>
                  {!isCurrent && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>

            </div>
          );
        })}
      </div>

      {/* Feature Comparison Matrix Table */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 shadow-md">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Detailed Feature Comparison Matrix
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Compare limits, AI reasoning capabilities, and study tools across all 4 tiers.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-extrabold">
                <th className="p-3.5">Feature / Capability</th>
                <th className="p-3.5 text-center">Student Free</th>
                <th className="p-3.5 text-center text-indigo-600 dark:text-indigo-400">Scholar Pro ($9/m)</th>
                <th className="p-3.5 text-center text-purple-600 dark:text-purple-400">Mastery Elite ($19/m)</th>
                <th className="p-3.5 text-center text-emerald-600 dark:text-emerald-400">Campus Pack ($49/m)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-semibold text-slate-700 dark:text-slate-300">
              
              <tr>
                <td className="p-3.5 font-bold">Document & Lecture Upload Limit</td>
                <td className="p-3.5 text-center text-slate-500">3 PDFs (10MB)</td>
                <td className="p-3.5 text-center font-bold text-indigo-600 dark:text-indigo-400">25 PDFs (50MB)</td>
                <td className="p-3.5 text-center font-bold text-purple-600 dark:text-purple-400">Unlimited</td>
                <td className="p-3.5 text-center font-bold text-emerald-600 dark:text-emerald-400">Unlimited Shared</td>
              </tr>

              <tr>
                <td className="p-3.5 font-bold">Underlying AI Model</td>
                <td className="p-3.5 text-center text-slate-500">Gemini 3.5 Flash Lite</td>
                <td className="p-3.5 text-center font-bold">Gemini 3.7 Flash</td>
                <td className="p-3.5 text-center font-bold text-purple-600 dark:text-purple-400">Gemini 2.5 Pro</td>
                <td className="p-3.5 text-center font-bold text-emerald-600 dark:text-emerald-400">Dedicated Gemini Pro</td>
              </tr>

              <tr>
                <td className="p-3.5 font-bold">Syllabus Gap & Out-of-Scope Detection</td>
                <td className="p-3.5 text-center text-slate-400">❌</td>
                <td className="p-3.5 text-center text-emerald-500 font-bold">✅ Yes</td>
                <td className="p-3.5 text-center text-emerald-500 font-bold">✅ Yes</td>
                <td className="p-3.5 text-center text-emerald-500 font-bold">✅ Yes</td>
              </tr>

              <tr>
                <td className="p-3.5 font-bold">University Mock Exam Simulator (Sec A, B, C)</td>
                <td className="p-3.5 text-center text-slate-400">❌</td>
                <td className="p-3.5 text-center text-emerald-500 font-bold">✅ Yes</td>
                <td className="p-3.5 text-center text-emerald-500 font-bold">✅ Yes</td>
                <td className="p-3.5 text-center text-emerald-500 font-bold">✅ Yes + TA Rubrics</td>
              </tr>

              <tr>
                <td className="p-3.5 font-bold">6-Persona Multi-Lens Explainer</td>
                <td className="p-3.5 text-center text-slate-400">❌</td>
                <td className="p-3.5 text-center text-emerald-500 font-bold">✅ Yes</td>
                <td className="p-3.5 text-center text-emerald-500 font-bold">✅ Yes</td>
                <td className="p-3.5 text-center text-emerald-500 font-bold">✅ Yes</td>
              </tr>

              <tr>
                <td className="p-3.5 font-bold">FAANG Placement & Code Tracing Mode</td>
                <td className="p-3.5 text-center text-slate-400">❌</td>
                <td className="p-3.5 text-center text-slate-400">❌</td>
                <td className="p-3.5 text-center text-emerald-500 font-bold">✅ Yes</td>
                <td className="p-3.5 text-center text-emerald-500 font-bold">✅ Yes</td>
              </tr>

              <tr>
                <td className="p-3.5 font-bold">Shared Cohort Seats & Collaboration</td>
                <td className="p-3.5 text-center text-slate-400">1 User</td>
                <td className="p-3.5 text-center text-slate-400">1 User</td>
                <td className="p-3.5 text-center text-slate-400">1 User</td>
                <td className="p-3.5 text-center font-bold text-emerald-600 dark:text-emerald-400">10 Student Seats</td>
              </tr>

            </tbody>
          </table>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-4 shadow-md">
        <h2 className="text-xl font-black text-slate-900 dark:text-white">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3 pt-2">
          {faqs.map((faq, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 transition-colors"
            >
              <button
                type="button"
                onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                className="flex w-full items-center justify-between text-left text-xs sm:text-sm font-bold text-slate-900 dark:text-white"
              >
                <span>{faq.q}</span>
                <span className="text-base text-slate-400">{activeFaq === i ? '−' : '+'}</span>
              </button>
              {activeFaq === i && (
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                  {faq.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
