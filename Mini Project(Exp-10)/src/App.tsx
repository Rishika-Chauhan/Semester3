import React, { useState, useEffect } from 'react';
import { StudyMateProvider, useStudyMate } from './context/StudyMateContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { HomeDashboard } from './components/dashboard/HomeDashboard';
import { DocumentViewer } from './components/upload/DocumentViewer';
import { AIChatInterface } from './components/chat/AIChatInterface';
import { QuizGeneratorModal } from './components/quiz/QuizGeneratorModal';
import { QuizSession } from './components/quiz/QuizSession';
import { QuizResults } from './components/quiz/QuizResults';
import { FlashcardDeck } from './components/flashcards/FlashcardDeck';
import { AnalyticsDashboard } from './components/analytics/AnalyticsDashboard';
import { StudyPlannerView } from './components/planner/StudyPlannerView';
import { ExamSetupModal } from './components/exam/ExamSetupModal';
import { ExamSession } from './components/exam/ExamSession';
import { ExamGradingReport } from './components/exam/ExamGradingReport';
import { ExplainItBetterModal } from './components/explainer/ExplainItBetterModal';
import { DocumentUploadModal } from './components/upload/DocumentUploadModal';
import { SettingsModal } from './components/settings/SettingsModal';
import { LoginPage } from './components/auth/LoginPage';
import { ProfileModal } from './components/auth/ProfileModal';
import { StudyPacksHub } from './components/packs/StudyPacksHub';
import { SubscriptionPacks } from './components/subscription/SubscriptionPacks';
import { FlashcardModal } from './components/flashcards/FlashcardModal';
import { TopicVideoRecommendations } from './components/video/TopicVideoRecommendations';
import { RewardsHub } from './components/rewards/RewardsHub';
import { LevelUpModal } from './components/rewards/LevelUpModal';
import { XpToastContainer } from './components/rewards/XpToastContainer';
import { QuizQuestion, QuizAttempt, ExamPaper } from './types';
import { BrainCircuit, GraduationCap } from 'lucide-react';

const MainContent: React.FC = () => {
  const { 
    currentUser,
    activeTab, 
    setActiveTab, 
    recordQuizAttempt, 
    recordExamSubmission,
    setIsQuizModalOpen,
    setIsExamModalOpen,
    isFlashcardModalOpen,
    setIsFlashcardModalOpen,
    flashcardModalSubjectId,
    flashcardModalPackTitle,
    selectedSubjectId,
    videoSearchTopic,
    settings
  } = useStudyMate();

  // Active Interactive Sessions (MUST be declared unconditionally at top of component)
  const [activeQuizQuestions, setActiveQuizQuestions] = useState<QuizQuestion[] | null>(null);
  const [activeQuizTopic, setActiveQuizTopic] = useState('');
  const [activeQuizDiff, setActiveQuizDiff] = useState<'Easy' | 'Medium' | 'Hard' | 'University'>('Medium');
  const [completedQuizAttempt, setCompletedQuizAttempt] = useState<QuizAttempt | null>(null);

  const [activeExamPaper, setActiveExamPaper] = useState<ExamPaper | null>(null);
  const [completedExamPaper, setCompletedExamPaper] = useState<ExamPaper | null>(null);

  // Ensure document HTML has the correct theme class
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // If student is not logged in, display the Login & Onboarding Portal
  if (!currentUser) {
    return <LoginPage key="auth-login-portal" />;
  }

  const handleStartQuiz = (questions: QuizQuestion[], topic: string, diff: any) => {
    setActiveQuizQuestions(questions);
    setActiveQuizTopic(topic);
    setActiveQuizDiff(diff);
    setCompletedQuizAttempt(null);
  };

  const handleFinishQuiz = (attempt: QuizAttempt) => {
    recordQuizAttempt(attempt);
    setCompletedQuizAttempt(attempt);
    setActiveQuizQuestions(null);
  };

  const handleStartExam = (paper: ExamPaper) => {
    setActiveExamPaper(paper);
    setCompletedExamPaper(null);
  };

  const handleFinishExam = (gradedExam: ExamPaper) => {
    recordExamSubmission(gradedExam);
    setCompletedExamPaper(gradedExam);
    setActiveExamPaper(null);
  };

  return (
    <div key={`user-session-${currentUser.id}`} className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100 flex flex-col font-sans transition-colors duration-200 animate-fade-in">
      <Navbar />

      <div className="flex flex-1">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-h-[calc(100vh-4rem)]">
          
          {/* 1. Dashboard */}
          {activeTab === 'dashboard' && <HomeDashboard />}

          {/* 1a. Rewards & Motivation Hub */}
          {activeTab === 'rewards' && <RewardsHub />}

          {/* 1b. Curated YouTube Video Lessons Hub */}
          {activeTab === 'videos' && <TopicVideoRecommendations initialTopic={videoSearchTopic} />}

          {/* 1c. Study Packs Hub */}
          {activeTab === 'packs' && <StudyPacksHub />}

          {/* 1d. Subscription & Pricing Plans */}
          {activeTab === 'pricing' && <SubscriptionPacks />}

          {/* 2. Documents */}
          {activeTab === 'documents' && <DocumentViewer />}

          {/* 3. AI Chat (RAG) */}
          {activeTab === 'chat' && <AIChatInterface />}

          {/* 4. Smart Quiz Engine */}
          {activeTab === 'quiz' && (
            <div>
              {activeQuizQuestions ? (
                <QuizSession
                  questions={activeQuizQuestions}
                  topic={activeQuizTopic}
                  difficulty={activeQuizDiff}
                  subjectId={selectedSubjectId || 'os'}
                  onFinishQuiz={handleFinishQuiz}
                  onCancel={() => setActiveQuizQuestions(null)}
                />
              ) : completedQuizAttempt ? (
                <QuizResults
                  attempt={completedQuizAttempt}
                  onRetake={() => {
                    setActiveQuizQuestions(completedQuizAttempt.questions);
                    setCompletedQuizAttempt(null);
                  }}
                  onDone={() => setCompletedQuizAttempt(null)}
                />
              ) : (
                <div className="text-center py-16 glass-panel rounded-3xl space-y-4 max-w-lg mx-auto shadow-sm">
                  <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600 border border-emerald-200 mx-auto text-2xl">
                    <BrainCircuit className="h-8 w-8" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">Smart Quiz Generator</h2>
                  <p className="text-xs text-slate-600">
                    Generate diagnostic MCQs directly from your lecture notes with instant hint reveals and explanations.
                  </p>
                  <div className="pt-2">
                    <button
                      onClick={() => setIsQuizModalOpen(true)}
                      className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition-all"
                    >
                      Configure & Launch Quiz
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 5. Flashcards */}
          {activeTab === 'flashcards' && <FlashcardDeck />}

          {/* 6. Learning Analytics */}
          {activeTab === 'analytics' && <AnalyticsDashboard />}

          {/* 7. AI Study Planner */}
          {activeTab === 'planner' && <StudyPlannerView />}

          {/* 8. University Exam Mode */}
          {activeTab === 'exam' && (
            <div>
              {activeExamPaper ? (
                <ExamSession
                  exam={activeExamPaper}
                  onFinishGrading={handleFinishExam}
                  onExit={() => setActiveExamPaper(null)}
                />
              ) : completedExamPaper ? (
                <ExamGradingReport
                  exam={completedExamPaper}
                  onDone={() => setCompletedExamPaper(null)}
                />
              ) : (
                <div className="text-center py-16 glass-panel rounded-3xl space-y-4 max-w-lg mx-auto shadow-sm">
                  <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-purple-50 text-purple-600 border border-purple-200 mx-auto text-2xl">
                    <GraduationCap className="h-8 w-8" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">University Exam Mode</h2>
                  <p className="text-xs text-slate-600">
                    Simulate full university exam papers (Section A: 10m, Section B: 20m, Section C: 30m) with AI rubric-based grading.
                  </p>
                  <div className="pt-2">
                    <button
                      onClick={() => setIsExamModalOpen(true)}
                      className="px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-md shadow-purple-600/20 transition-all"
                    >
                      Start University Mock Exam
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 9. Explain It Better Tab */}
          {activeTab === 'explainer' && (
            <div className="text-center py-16 glass-panel rounded-3xl space-y-4 max-w-lg mx-auto shadow-sm">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-pink-50 text-pink-600 border border-pink-200 mx-auto text-2xl">
                💡
              </div>
              <h2 className="text-xl font-bold text-slate-900">"Explain It Better" Multi-Persona Engine</h2>
              <p className="text-xs text-slate-600">
                Understand any concept through 6 distinct pedagogical lenses: 👶 5-Year-Old, 🎓 College Student, 💼 Tech Interview, 🧑‍🏫 Teacher, ⚡ 30s Speed Run, or 📖 Deep Dive.
              </p>
              <div className="pt-2">
                <ExplainItBetterModal />
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Global Modals & Feedback Overlays */}
      <DocumentUploadModal />
      <QuizGeneratorModal onStartQuiz={handleStartQuiz} />
      <ExamSetupModal onStartExam={handleStartExam} />
      <ExplainItBetterModal />
      <SettingsModal />
      <ProfileModal />
      <LevelUpModal />
      <XpToastContainer />
      <FlashcardModal 
        isOpen={isFlashcardModalOpen}
        onClose={() => setIsFlashcardModalOpen(false)}
        subjectId={flashcardModalSubjectId}
        packTitle={flashcardModalPackTitle}
      />

    </div>
  );
};

export function App() {
  return (
    <StudyMateProvider>
      <MainContent />
    </StudyMateProvider>
  );
}

export default App;
