export type SubjectId = 'dsa' | 'maths' | 'os' | 'electronics' | 'dbms' | 'cn' | string;

export type SubscriptionTier = 'free' | 'pro' | 'elite' | 'campus';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  university: string;
  major: string;
  semester?: string;
  avatar?: string;
  joinedDate: string;
  subscriptionTier?: SubscriptionTier;
}

export interface Subject {
  id: SubjectId;
  name: string;
  code: string;
  icon: string;
  color: string;
  progress: number; // 0 - 100
  totalTopics: number;
  masteredTopics: number;
  lastActive: string;
  description: string;
}

export interface DocumentChunk {
  id: string;
  docId: string;
  text: string;
  pageNumber?: number;
  sectionTitle?: string;
  chunkIndex?: number;
  tokenCount?: number;
  embedding?: number[];
  metadata?: {
    userId?: string;
    subjectId?: string;
    documentTitle?: string;
    fileName?: string;
    sourceType?: string;
  };
}

export type IndexStatus = 'pending' | 'processing' | 'ready' | 'fallback' | 'error';

export interface DefinitionItem {
  term: string;
  definition: string;
  context?: string;
}

export interface FormulaItem {
  name: string;
  latex: string;
  description: string;
  variables?: { [key: string]: string };
}

export interface QuestionItem {
  id: string;
  type: 'mcq' | 'short' | 'long';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  marks: number;
  topic: string;
}

export interface StudyDocument {
  id: string;
  subjectId: SubjectId;
  title: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt' | 'md' | 'image' | 'notes';
  fileSize: number;
  uploadedAt: string;
  pageCount?: number;
  summary: string;
  topics: string[];
  missingTopics?: string[];
  syllabusGaps?: string[];
  definitions: DefinitionItem[];
  formulas: FormulaItem[];
  questions?: QuestionItem[];
  rawText: string;
  chunks: DocumentChunk[];
  flashcardIds: string[];
  status: 'processing' | 'ready' | 'error';
  indexStatus?: IndexStatus;
}

export interface Flashcard {
  id: string;
  docId?: string;
  subjectId: SubjectId;
  topic: string;
  front: string;
  back: string;
  // SM-2 Spaced Repetition parameters
  repetitionNumber: number; // 0, 1, 2, ...
  intervalDays: number; // days until next review
  easeFactor: number; // 1.3 - 2.5 (default 2.5)
  nextReviewDate: string; // ISO date string
  lastReviewedDate?: string;
  masteryScore: number; // 0 to 100
  state: 'new' | 'learning' | 'review' | 'mastered';
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
  topicTag: string;
}

export interface QuizAttempt {
  id: string;
  subjectId: SubjectId;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'University';
  questions: QuizQuestion[];
  userAnswers: { [questionId: string]: number };
  score: number;
  totalQuestions: number;
  percentage: number;
  completedAt: string;
  timeSpentSeconds: number;
  diagnostics: {
    strongAreas: string[];
    weakAreas: string[];
    recommendation: string;
  };
}

export interface StudyTask {
  id: string;
  title: string;
  topic: string;
  type: 'theory' | 'flashcards' | 'quiz' | 'exam' | 'revision';
  durationMinutes: number;
  completed: boolean;
}

export interface StudyDay {
  dayNumber: number;
  date: string;
  title: string;
  totalMinutes: number;
  tasks: StudyTask[];
}

export interface StudyPlan {
  id: string;
  subjectId: SubjectId;
  examName: string;
  targetDate: string;
  daysLeft: number;
  dailyHours: number;
  skillLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  createdAt: string;
  days: StudyDay[];
}

export interface ExamSectionQuestion {
  id: string;
  number: number;
  question: string;
  marks: number;
  modelAnswer?: string;
  keyConcepts?: string[];
}

export interface ExamSection {
  id: 'A' | 'B' | 'C';
  title: string;
  description: string;
  questionCount: number;
  marksPerQuestion: number;
  totalMarks: number;
  questions: ExamSectionQuestion[];
}

export interface ExamSubmissionQuestionFeedback {
  questionId: string;
  userAnswer: string;
  scoreAwarded: number;
  maxMarks: number;
  feedback: string;
  missingConcepts: string[];
  strengthPoints: string[];
}

export interface ExamPaper {
  id: string;
  subjectId: SubjectId;
  title: string;
  durationMinutes: number;
  totalMarks: number;
  difficulty: 'College' | 'University' | 'Competitive';
  sections: ExamSection[];
  completedAt?: string;
  userAnswers?: { [questionId: string]: string };
  feedbackReport?: {
    totalScore: number;
    maxScore: number;
    percentage: number;
    grade: string;
    summaryFeedback: string;
    sectionBreakdown: { [sectionId: string]: { score: number; max: number } };
    questionFeedback: ExamSubmissionQuestionFeedback[];
  };
}

export interface RAGCitation {
  docId?: string;
  docTitle: string;
  chunkId?: string;
  snippet: string;
  pageNumber?: number;
  sectionTitle?: string;
}

export type RAGScopeStatus = 'in_document' | 'not_in_document' | 'partially_in_document' | 'gap_analysis';
export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface RAGResponse {
  answer: string;
  scopeStatus: RAGScopeStatus;
  isInDocument: boolean;
  confidence: ConfidenceLevel;
  confidenceScore?: number;
  citations: RAGCitation[];
  missingTopicsList?: string[];
  followUpSuggestions?: string[];
  analogy?: string;
  diagram?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  subjectId?: SubjectId;
  docId?: string;
  isInDocument?: boolean;
  scopeStatus?: RAGScopeStatus;
  confidence?: ConfidenceLevel;
  confidenceScore?: number;
  missingTopicsList?: string[];
  citations?: RAGCitation[];
  diagram?: string; // ASCII flowchart or code block
  analogy?: string;
  followUpSuggestions?: string[];
  persona?: 'beginner' | 'college' | 'interview' | 'teacher' | 'speedrun' | 'deepdive';
}

export type ExplainPersona = 'beginner' | 'college' | 'interview' | 'teacher' | 'speedrun' | 'deepdive';

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  xpReward: number;
  gemReward: number;
  isCompleted: boolean;
  completed?: boolean;
  isClaimed: boolean;
  claimed?: boolean;
  icon: string;
  actionType: 'flashcard' | 'quiz' | 'note_upload' | 'chat' | 'video' | 'exam' | string;
}

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'diamond' | 'legendary';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: 'habits' | 'mastery' | 'exam' | 'explorer' | string;
  tier: BadgeTier;
  icon: string;
  progress: number;
  maxProgress: number;
  unlocked: boolean;
  unlockedAt?: string;
  xpReward: number;
  gemReward: number;
}

export interface ShopPerk {
  id: string;
  name: string;
  description: string;
  category: 'theme' | 'avatar_frame' | 'booster' | 'certificate' | 'shield' | string;
  type?: 'theme' | 'frame' | 'shield' | 'certificate' | string;
  costGems?: number;
  priceGems: number;
  icon: string;
  color: string;
  isOwned?: boolean;
  isEquipped?: boolean;
  previewData?: string;
  value?: string;
}

export interface XpGainToast {
  id: string;
  amount: number;
  gems?: number;
  reason: string;
  icon?: string;
}

export interface LeaderboardUser {
  id?: string;
  rank: number;
  name: string;
  university: string;
  xp: number;
  level: number;
  levelTitle: string;
  streakDays: number;
  avatar: string;
  isCurrentUser?: boolean;
}

export interface UserStats {
  streakDays: number;
  lastStudyDate: string;
  totalStudyMinutes: number;
  totalCardsReviewed: number;
  quizzesCompleted: number;
  averageQuizScore: number;
  subjectMastery: { [subjectId: string]: number };
  weakTopics: string[];
  strongTopics: string[];
  // Gamification & Rewards
  xp: number;
  level: number;
  levelTitle: string;
  gems: number;
  streakShields: number;
  unlockedBadgeIds: string[];
  unlockedPerkIds: string[];
  equippedTheme: string;
  equippedFrame: string;
  dailyQuests: DailyQuest[];
  league: 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond' | 'Master' | string;
  recentXpGains: Array<{ id: string; amount: number; gems?: number; reason: string; timestamp: string }>;
  aiDailyRecommendation: {
    subject: string;
    topic: string;
    message: string;
    actionType: 'quiz' | 'flashcard' | 'read' | 'exam';
    targetId?: string;
  };
}

export interface AppSettings {
  geminiApiKey: string;
  model: string;
  useOfflineDemoMode: boolean;
  soundEnabled: boolean;
  theme: 'dark' | 'light';
  firebaseConfig?: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
  };
}

export interface StudyPack {
  id: string;
  subjectId: SubjectId;
  title: string;
  code: string;
  badge: string;
  icon: string;
  color: string;
  rating: number;
  studentsCount: number;
  description: string;
  keyTopics: string[];
  missingTopics: string[];
  docCount: number;
  flashcardCount: number;
  quizCount: number;
  hasExam: boolean;
  estimatedHours: number;
  docId?: string;
  isCustom?: boolean;
}

export interface SubscriptionPlan {
  id: SubscriptionTier;
  name: string;
  subtitle: string;
  badge?: string;
  popular?: boolean;
  icon: string;
  color: string;
  monthlyPrice: number;
  annualPrice: number; // monthly equivalent when billed annually
  documentLimit: string;
  chatQueriesLimit: string;
  geminiModel: string;
  features: string[];
  highlightFeatures: string[];
  excludedFeatures?: string[];
  ctaLabel: string;
}

export type VideoCategoryBadge = 'Beginner' | 'Intermediate' | 'Deep Dive' | 'Exam Crash Course' | 'Visual Animation' | 'Code Along';

export interface VideoTimestamp {
  time: string; // e.g. "02:15"
  seconds: number;
  label: string;
}

export interface RecommendedVideo {
  id: string; // YouTube Video ID (e.g. "dQw4w9WgXcQ" or playlist id)
  title: string;
  channelTitle: string;
  channelAvatar?: string;
  channelVerified?: boolean;
  thumbnailUrl: string;
  duration: string; // e.g. "14:28"
  viewCount: string; // e.g. "1.2M views"
  publishedAt?: string; // e.g. "3 months ago"
  reason: string; // e.g. "🔥 Most popular university semester lecture with 1.4M views"
  category: VideoCategoryBadge;
  topicTag: string;
  description?: string;
  tags: string[];
  keyTimestamps?: VideoTimestamp[];
  youtubeUrl: string;
  embedUrl: string;
}

