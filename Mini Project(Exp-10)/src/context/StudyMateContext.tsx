import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  Subject, 
  StudyDocument, 
  Flashcard, 
  QuizAttempt, 
  StudyPlan, 
  ExamPaper, 
  UserStats, 
  AppSettings,
  ExplainPersona,
  UserProfile,
  SubscriptionTier,
  StudyPack,
  XpGainToast
} from '../types';
import { 
  loadSubjects, saveSubjects,
  loadDocuments, saveDocuments,
  loadFlashcards, saveFlashcards,
  loadQuizzes, saveQuizAttempt,
  loadStudyPlans, saveStudyPlans,
  loadExams, saveExams,
  loadStats, saveStats,
  loadSettings, saveSettings,
  loadCurrentUser, saveCurrentUser, DEMO_USER,
  loadStudyPacks, saveStudyPacks,
  generateStudyPackFromDocument,
  clearAllData
} from '../services/storage';
import { chunkDocument } from '../services/rag';
import { vectorStore } from '../services/vectorStore';
import { generateEmbeddings } from '../services/embeddings';
import { saveUserDocumentToFirebase, deleteUserDocumentFromFirebase } from '../services/firebase';
import { calculateNextReview, ReviewRating } from '../services/spacedRepetition';
import { 
  getLevelInfo, 
  playRewardChime, 
  playLevelUpFanfare, 
  SHOP_PERKS, 
  DEFAULT_DAILY_QUESTS, 
  MASTER_ACHIEVEMENTS 
} from '../services/rewards';
import confetti from 'canvas-confetti';

export type NavTab = 
  | 'dashboard'
  | 'packs'
  | 'rewards'
  | 'pricing'
  | 'documents'
  | 'chat'
  | 'videos'
  | 'quiz'
  | 'flashcards'
  | 'analytics'
  | 'planner'
  | 'exam'
  | 'explainer'
  | 'settings';

export interface LevelUpCelebrationInfo {
  level: number;
  title: string;
  unlockedRewards: string[];
}

interface StudyMateContextType {
  // User Authentication & Subscription
  currentUser: UserProfile | null;
  currentTier: SubscriptionTier;
  upgradeSubscription: (tier: SubscriptionTier) => void;
  isPricingModalOpen: boolean;
  setIsPricingModalOpen: (open: boolean) => void;
  login: (email: string, name?: string, university?: string, major?: string) => void;
  loginAsDemo: () => void;
  logout: () => void;
  updateProfile: (profileData: Partial<UserProfile>) => void;
  isProfileModalOpen: boolean;
  setIsProfileModalOpen: (open: boolean) => void;

  // Navigation & View
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  selectedSubjectId: string | null;
  setSelectedSubjectId: (id: string | null) => void;
  selectedDocId: string | null;
  setSelectedDocId: (id: string | null) => void;
  globalSearch: string;
  setGlobalSearch: (query: string) => void;
  videoSearchTopic: string;
  setVideoSearchTopic: (topic: string) => void;
  openVideoLesson: (topic: string) => void;

  // Active Modals
  isUploadModalOpen: boolean;
  setIsUploadModalOpen: (open: boolean) => void;
  isQuizModalOpen: boolean;
  setIsQuizModalOpen: (open: boolean) => void;
  isExamModalOpen: boolean;
  setIsExamModalOpen: (open: boolean) => void;
  isExplainModalOpen: boolean;
  setIsExplainModalOpen: (open: boolean) => void;
  explainTopicTarget: string;
  setExplainTopicTarget: (topic: string) => void;
  isSettingsModalOpen: boolean;
  setIsSettingsModalOpen: (open: boolean) => void;
  isFlashcardModalOpen: boolean;
  setIsFlashcardModalOpen: (open: boolean) => void;
  flashcardModalSubjectId: string | null;
  setFlashcardModalSubjectId: (id: string | null) => void;
  flashcardModalPackTitle: string | null;
  setFlashcardModalPackTitle: (title: string | null) => void;

  // Rewards & Gamification
  activeToasts: XpGainToast[];
  dismissToast: (id: string) => void;
  levelUpCelebration: LevelUpCelebrationInfo | null;
  dismissLevelUp: () => void;
  addXp: (amount: number, reason: string, gemsBonus?: number) => void;
  awardAction: (actionType: 'flashcard' | 'quiz' | 'doc_upload' | 'doc_update' | 'chat_ask' | 'video_watch' | 'exam_complete', extraScore?: number) => void;
  claimQuestReward: (questId: string) => void;
  purchasePerk: (perkId: string) => { success: boolean; message: string };
  equipTheme: (themeId: string) => void;
  equipFrame: (frameId: string) => void;

  // Data
  subjects: Subject[];
  documents: StudyDocument[];
  studyPacks: StudyPack[];
  setStudyPacks: React.Dispatch<React.SetStateAction<StudyPack[]>>;
  flashcards: Flashcard[];
  quizzes: QuizAttempt[];
  studyPlans: StudyPlan[];
  exams: ExamPaper[];
  stats: UserStats;
  settings: AppSettings;

  // Actions
  addSubject: (subject: Partial<Subject>) => void;
  deleteSubject: (subjectId: string) => void;
  addDocument: (doc: StudyDocument) => void;
  updateDocument: (doc: StudyDocument) => void;
  deleteDocument: (docId: string) => void;
  addFlashcards: (cards: Flashcard[]) => void;
  reviewFlashcard: (cardId: string, rating: ReviewRating) => void;
  recordQuizAttempt: (attempt: QuizAttempt) => void;
  createStudyPlan: (plan: StudyPlan) => void;
  saveStudyPlan: (plan: StudyPlan) => void;
  togglePlanTask: (planId: string, dayNumber: number, taskId: string) => void;
  recordExamSubmission: (exam: ExamPaper) => void;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  triggerConfetti: () => void;
  clearAllData: () => void;
}

const StudyMateContext = createContext<StudyMateContextType | undefined>(undefined);

export const StudyMateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // User Authentication State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(loadCurrentUser);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [videoSearchTopic, setVideoSearchTopic] = useState<string>('Deadlocks & Banker\'s Algorithm');

  // Modals
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [isExplainModalOpen, setIsExplainModalOpen] = useState(false);
  const [explainTopicTarget, setExplainTopicTarget] = useState('Deadlock');
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isFlashcardModalOpen, setIsFlashcardModalOpen] = useState(false);
  const [flashcardModalSubjectId, setFlashcardModalSubjectId] = useState<string | null>(null);
  const [flashcardModalPackTitle, setFlashcardModalPackTitle] = useState<string | null>(null);
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);

  // Gamification & Rewards State
  const [activeToasts, setActiveToasts] = useState<XpGainToast[]>([]);
  const [levelUpCelebration, setLevelUpCelebration] = useState<LevelUpCelebrationInfo | null>(null);

  // Entities
  const [subjects, setSubjects] = useState<Subject[]>(loadSubjects);
  const [documents, setDocuments] = useState<StudyDocument[]>(loadDocuments);
  const [studyPacks, setStudyPacks] = useState<StudyPack[]>(loadStudyPacks);
  const [flashcards, setFlashcards] = useState<Flashcard[]>(loadFlashcards);
  const [quizzes, setQuizzes] = useState<QuizAttempt[]>(loadQuizzes);
  const [studyPlans, setStudyPlans] = useState<StudyPlan[]>(loadStudyPlans);
  const [exams, setExams] = useState<ExamPaper[]>(loadExams);
  const [stats, setStats] = useState<UserStats>(loadStats);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  // Initialize theme on mount & index vectors into vectorStore
  useEffect(() => {
    // If existing currentUser has old unsplash photo or missing avatar, update to cartoon
    if (currentUser && (currentUser.avatar?.includes('unsplash.com') || !currentUser.avatar)) {
      const updatedUser: UserProfile = {
        ...currentUser,
        avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(currentUser.name || 'Rishika')}&backgroundColor=ffd5dc,b6e3f4,c0aede,d1d4f9,ffdfbf`
      };
      setCurrentUser(updatedUser);
      saveCurrentUser(updatedUser);
    }

    if (stats.equippedTheme && stats.equippedTheme !== 'default') {
      document.documentElement.setAttribute('data-theme', stats.equippedTheme);
    }

    // Index all existing documents into vector store
    documents.forEach(d => {
      if (d.chunks && d.chunks.length > 0) {
        vectorStore.addVectors(d.chunks, d.title || d.fileName);
      }
    });

    // Background embedding generation for chunks without embeddings
    const generateMissingEmbeddings = async () => {
      for (const doc of documents) {
        const missing = (doc.chunks || []).filter(c => !c.embedding || c.embedding.length === 0);
        if (missing.length > 0) {
          try {
            const texts = missing.map(c => c.text);
            const embeddings = await generateEmbeddings(texts);
            missing.forEach((chunk, idx) => {
              if (embeddings[idx] && embeddings[idx].length > 0) {
                chunk.embedding = embeddings[idx];
              }
            });
            vectorStore.addVectors(doc.chunks, doc.title || doc.fileName);
          } catch (err) {
            console.debug('[StudyMateContext] Background embedding indexing delayed:', err);
          }
        }
      }
    };

    generateMissingEmbeddings();
  }, []);

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (e) {}
  };

  const dismissToast = (id: string) => {
    setActiveToasts(prev => prev.filter(t => t.id !== id));
  };

  const dismissLevelUp = () => {
    setLevelUpCelebration(null);
  };

  const addXp = (amount: number, reason: string, gemsBonus: number = 0) => {
    setStats(prevStats => {
      const oldLevel = prevStats.level || 1;
      const currentXp = prevStats.xp || 0;
      const newXp = currentXp + amount;
      const currentGems = prevStats.gems || 0;
      const newGems = currentGems + (gemsBonus || 0);
      const newLevelInfo = getLevelInfo(newXp);
      
      const didLevelUp = newLevelInfo.level > oldLevel;
      const finalGems = didLevelUp ? newGems + 50 : newGems;

      // Handle level up celebration
      if (didLevelUp) {
        setLevelUpCelebration({
          level: newLevelInfo.level,
          title: newLevelInfo.title,
          unlockedRewards: [
            `Earned Title: "${newLevelInfo.title}"`,
            `+50 Level-Up Bonus Gems 💎`,
            newLevelInfo.level >= 5 ? 'Unlocked Exclusive Master Avatar Frame!' : 'Unlocked High-Tier Daily Quest Multipliers!'
          ]
        });
        triggerConfetti();
        if (settings.soundEnabled) {
          playLevelUpFanfare();
        }
      } else {
        if (settings.soundEnabled) {
          playRewardChime();
        }
      }

      // Add floating toast
      const toastId = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const newToast: XpGainToast = {
        id: toastId,
        amount,
        reason,
        gems: (gemsBonus > 0 || didLevelUp) ? (gemsBonus + (didLevelUp ? 50 : 0)) : undefined
      };

      setActiveToasts(prev => [newToast, ...prev].slice(0, 4));

      setTimeout(() => {
        setActiveToasts(prev => prev.filter(t => t.id !== toastId));
      }, 4000);

      const updatedStats: UserStats = {
        ...prevStats,
        xp: newXp,
        gems: finalGems,
        level: newLevelInfo.level,
        levelTitle: newLevelInfo.title,
      };
      saveStats(updatedStats);
      return updatedStats;
    });
  };

  const awardAction = (
    actionType: 'flashcard' | 'quiz' | 'doc_upload' | 'doc_update' | 'chat_ask' | 'video_watch' | 'exam_complete',
    extraScore?: number
  ) => {
    let xp = 15;
    let gems = 2;
    let reason = 'Study Practice';

    switch (actionType) {
      case 'flashcard':
        xp = 20;
        gems = 3;
        reason = 'Flashcard Reviewed';
        break;
      case 'quiz':
        const score = extraScore ?? 75;
        xp = score >= 90 ? 120 : score >= 70 ? 85 : 50;
        gems = score >= 90 ? 25 : score >= 70 ? 15 : 8;
        reason = score >= 90 ? 'Quiz Mastered (90%+)' : 'Quiz Completed';
        break;
      case 'doc_upload':
        xp = 120;
        gems = 30;
        reason = 'New Lecture Note Indexed';
        break;
      case 'doc_update':
        xp = 50;
        gems = 10;
        reason = 'Note Re-Indexed';
        break;
      case 'chat_ask':
        xp = 25;
        gems = 5;
        reason = 'AI Tutor Query';
        break;
      case 'video_watch':
        xp = 40;
        gems = 8;
        reason = 'Video Lesson Watched';
        break;
      case 'exam_complete':
        const examScore = extraScore ?? 80;
        xp = examScore >= 80 ? 250 : 180;
        gems = examScore >= 80 ? 50 : 30;
        reason = 'Mock Exam Submitted';
        break;
    }

    // Check and update daily quests
    setStats(prevStats => {
      const quests = (prevStats.dailyQuests && prevStats.dailyQuests.length > 0)
        ? [...prevStats.dailyQuests]
        : [...DEFAULT_DAILY_QUESTS];

      let questUpdated = false;
      const updatedQuests = quests.map(quest => {
        let match = false;
        if (actionType === 'flashcard' && quest.id === 'quest-flashcards') match = true;
        if (actionType === 'quiz' && quest.id === 'quest-quiz') match = true;
        if ((actionType === 'doc_upload' || actionType === 'doc_update') && quest.id === 'quest-doc-upload') match = true;
        if (actionType === 'chat_ask' && quest.id === 'quest-chat-query') match = true;
        if (actionType === 'video_watch' && quest.id === 'quest-video-lesson') match = true;

        if (match && !quest.completed) {
          questUpdated = true;
          const nextVal = Math.min(quest.target, quest.current + 1);
          return {
            ...quest,
            current: nextVal,
            completed: nextVal >= quest.target
          };
        }
        return quest;
      });

      // Check badge unlocks
      const currentBadges = new Set(prevStats.unlockedBadgeIds || []);
      const newBadges: string[] = [];

      if (actionType === 'video_watch' && !currentBadges.has('explorer-yt')) {
        newBadges.push('explorer-yt');
      }
      if (actionType === 'doc_upload' && !currentBadges.has('doc-first')) {
        newBadges.push('doc-first');
      }
      if (actionType === 'quiz' && !currentBadges.has('quiz-first')) {
        newBadges.push('quiz-first');
      }
      if (actionType === 'quiz' && (extraScore ?? 0) >= 90 && !currentBadges.has('quiz-ace')) {
        newBadges.push('quiz-ace');
      }
      if (actionType === 'exam_complete' && !currentBadges.has('exam-ready')) {
        newBadges.push('exam-ready');
      }

      newBadges.forEach(bId => currentBadges.add(bId));

      const updatedStats: UserStats = {
        ...prevStats,
        dailyQuests: questUpdated ? updatedQuests : quests,
        unlockedBadgeIds: Array.from(currentBadges)
      };
      saveStats(updatedStats);
      return updatedStats;
    });

    // Add XP & Gems
    addXp(xp, reason, gems);
  };

  const claimQuestReward = (questId: string) => {
    setStats(prev => {
      const quest = prev.dailyQuests?.find(q => q.id === questId);
      if (!quest || !quest.completed || quest.claimed) return prev;

      const updatedQuests = (prev.dailyQuests || []).map(q => 
        q.id === questId ? { ...q, claimed: true } : q
      );

      // Trigger reward
      addXp(quest.xpReward, `Daily Quest: ${quest.title}`, quest.gemReward);
      triggerConfetti();

      const updated: UserStats = {
        ...prev,
        dailyQuests: updatedQuests
      };
      saveStats(updated);
      return updated;
    });
  };

  const purchasePerk = (perkId: string): { success: boolean; message: string } => {
    const perk = SHOP_PERKS.find(p => p.id === perkId);
    if (!perk) return { success: false, message: 'Item not found in Vault.' };

    const ownedPerks = stats.unlockedPerkIds || [];
    if (ownedPerks.includes(perkId) && perk.type !== 'shield') {
      return { success: false, message: 'You already own this perk!' };
    }

    if ((stats.gems || 0) < perk.priceGems) {
      return { success: false, message: `Need ${perk.priceGems - (stats.gems || 0)} more Gems 💎 to unlock this.` };
    }

    let updatedShields = stats.streakShields || 0;
    if (perk.type === 'shield') {
      updatedShields += 1;
    }

    const updatedPerks = Array.from(new Set([...ownedPerks, perkId]));
    const updatedGems = (stats.gems || 0) - perk.priceGems;

    let newTheme = stats.equippedTheme || 'default';
    let newFrame = stats.equippedFrame || 'none';

    if (perk.type === 'theme') {
      newTheme = perk.value || perk.id;
      document.documentElement.setAttribute('data-theme', perk.value || perk.id);
    } else if (perk.type === 'frame') {
      newFrame = perk.value || perk.id;
    }

    const updatedStats: UserStats = {
      ...stats,
      gems: updatedGems,
      streakShields: updatedShields,
      unlockedPerkIds: updatedPerks,
      equippedTheme: newTheme,
      equippedFrame: newFrame
    };

    setStats(updatedStats);
    saveStats(updatedStats);
    triggerConfetti();
    if (settings.soundEnabled) {
      playRewardChime();
    }

    return { success: true, message: `Successfully unlocked ${perk.name}!` };
  };

  const equipTheme = (themeId: string) => {
    document.documentElement.setAttribute('data-theme', themeId);
    const updated: UserStats = {
      ...stats,
      equippedTheme: themeId
    };
    setStats(updated);
    saveStats(updated);
  };

  const equipFrame = (frameId: string) => {
    const updated: UserStats = {
      ...stats,
      equippedFrame: frameId
    };
    setStats(updated);
    saveStats(updated);
  };

  const openVideoLesson = (topic: string) => {
    if (topic && topic.trim()) {
      setVideoSearchTopic(topic.trim());
    }
    setActiveTab('videos');
    awardAction('video_watch');
  };

  const addSubject = (subData: Partial<Subject>) => {
    const newSubject: Subject = {
      id: subData.id || `sub-${Date.now()}`,
      name: subData.name || 'New Subject',
      code: subData.code || 'GEN-101',
      icon: subData.icon || '📚',
      color: subData.color || 'from-indigo-600 to-purple-600',
      progress: 0,
      totalTopics: 10,
      masteredTopics: 0,
      lastActive: 'Just now',
      description: subData.description || 'Custom student study module.'
    };
    const updated = [...subjects, newSubject];
    setSubjects(updated);
    saveSubjects(updated);
  };

  const addDocument = (newDoc: StudyDocument) => {
    // 1. Ensure RAG chunks are properly generated with metadata
    const chunks = (newDoc.chunks && newDoc.chunks.length > 0)
      ? newDoc.chunks 
      : chunkDocument(newDoc.rawText, newDoc.id, {
          docTitle: newDoc.title,
          fileName: newDoc.fileName,
          subjectId: newDoc.subjectId,
          sourceType: newDoc.fileType
        });

    const docWithChunks: StudyDocument = {
      ...newDoc,
      chunks,
      indexStatus: newDoc.indexStatus || 'ready'
    };

    // 2. Add vectors to vectorStore index
    vectorStore.addVectors(chunks, newDoc.title || newDoc.fileName);

    // 3. Save to storage
    const updated = [docWithChunks, ...documents.filter(d => d.id !== newDoc.id)];
    setDocuments(updated);
    saveDocuments(updated);

    if (currentUser?.id) {
      saveUserDocumentToFirebase(currentUser.id, docWithChunks);
    }

    // 4. Automatically generate & register a Custom Study Pack for this note
    const activeSub = subjects.find(s => s.id === newDoc.subjectId);
    const newPack = generateStudyPackFromDocument(docWithChunks, activeSub?.name || 'General Coursework');
    const updatedPacks = [newPack, ...studyPacks.filter(p => p.docId !== newDoc.id)];
    setStudyPacks(updatedPacks);
    saveStudyPacks(updatedPacks);

    // 5. Dynamically update Subject mastery, syllabus topics count, and activity
    if (newDoc.topics && newDoc.topics.length > 0) {
      const subIndex = subjects.findIndex(s => s.id === newDoc.subjectId);
      if (subIndex !== -1) {
        const currentSub = subjects[subIndex];
        const updatedSub: Subject = {
          ...currentSub,
          totalTopics: Math.max(currentSub.totalTopics, currentSub.totalTopics + newDoc.topics.length),
          lastActive: 'Just now'
        };
        const updatedSubs = [...subjects];
        updatedSubs[subIndex] = updatedSub;
        setSubjects(updatedSubs);
        saveSubjects(updatedSubs);
      }
    }

    // 6. Update user study stats
    const updatedStats = { ...stats };
    updatedStats.totalStudyMinutes = (updatedStats.totalStudyMinutes || 0) + 10;
    setStats(updatedStats);
    saveStats(updatedStats);

    // 7. Award Gamification Rewards
    awardAction('doc_upload');
  };

  const updateDocument = (updatedDoc: StudyDocument) => {
    const chunks = (updatedDoc.chunks && updatedDoc.chunks.length > 0)
      ? updatedDoc.chunks 
      : chunkDocument(updatedDoc.rawText, updatedDoc.id, {
          docTitle: updatedDoc.title,
          fileName: updatedDoc.fileName,
          subjectId: updatedDoc.subjectId,
          sourceType: updatedDoc.fileType
        });

    const docWithChunks: StudyDocument = {
      ...updatedDoc,
      chunks,
      indexStatus: 'ready'
    };

    // Update vector store
    vectorStore.deleteDocument(docWithChunks.id);
    vectorStore.addVectors(chunks, docWithChunks.title || docWithChunks.fileName);

    const updated = documents.map(d => d.id === docWithChunks.id ? docWithChunks : d);
    setDocuments(updated);
    saveDocuments(updated);

    if (currentUser?.id) {
      saveUserDocumentToFirebase(currentUser.id, docWithChunks);
    }

    // Re-generate custom study pack
    const activeSub = subjects.find(s => s.id === docWithChunks.subjectId);
    const newPack = generateStudyPackFromDocument(docWithChunks, activeSub?.name || 'General Coursework');
    const updatedPacks = [newPack, ...studyPacks.filter(p => p.docId !== docWithChunks.id)];
    setStudyPacks(updatedPacks);
    saveStudyPacks(updatedPacks);

    // Award Gamification Rewards
    awardAction('doc_update');
  };

  const deleteDocument = (docId: string) => {
    vectorStore.deleteDocument(docId);

    const updated = documents.filter(d => d.id !== docId);
    setDocuments(updated);
    saveDocuments(updated);

    if (currentUser?.id) {
      deleteUserDocumentFromFirebase(currentUser.id, docId);
    }

    const updatedPacks = studyPacks.filter(p => p.docId !== docId);
    setStudyPacks(updatedPacks);
    saveStudyPacks(updatedPacks);

    if (selectedDocId === docId) setSelectedDocId(null);
  };

  const deleteSubject = (subjectId: string) => {
    // 1. Identify all documents belonging to this subject
    const subjectDocs = documents.filter(d => d.subjectId === subjectId);
    const subjectDocIds = new Set(subjectDocs.map(d => d.id));

    // 2. Clean up vector index and remote firebase docs
    for (const doc of subjectDocs) {
      vectorStore.deleteDocument(doc.id);
      if (currentUser?.id) {
        deleteUserDocumentFromFirebase(currentUser.id, doc.id);
      }
    }

    // 3. Remove documents
    const updatedDocs = documents.filter(d => d.subjectId !== subjectId);
    setDocuments(updatedDocs);
    saveDocuments(updatedDocs);

    // 4. Remove associated study packs
    const updatedPacks = studyPacks.filter(p => p.subjectId !== subjectId && !subjectDocIds.has(p.docId || ''));
    setStudyPacks(updatedPacks);
    saveStudyPacks(updatedPacks);

    // 5. Remove associated flashcards
    const updatedCards = flashcards.filter(f => f.subjectId !== subjectId && !subjectDocIds.has(f.docId || ''));
    setFlashcards(updatedCards);
    saveFlashcards(updatedCards);

    // 6. Remove associated study plans
    const updatedPlans = studyPlans.filter(p => p.subjectId !== subjectId);
    setStudyPlans(updatedPlans);
    saveStudyPlans(updatedPlans);

    // 7. Remove subject from state & localStorage
    const updatedSubjects = subjects.filter(s => s.id !== subjectId);
    setSubjects(updatedSubjects);
    saveSubjects(updatedSubjects);

    // 8. Reset selections if deleted subject or its documents were active
    if (selectedSubjectId === subjectId) {
      setSelectedSubjectId(null);
    }
    if (selectedDocId && subjectDocIds.has(selectedDocId)) {
      setSelectedDocId(null);
    }
  };

  const addFlashcards = (newCards: Flashcard[]) => {
    const updated = [...newCards, ...flashcards];
    setFlashcards(updated);
    saveFlashcards(updated);
  };

  const reviewFlashcard = (cardId: string, rating: ReviewRating) => {
    const cardIndex = flashcards.findIndex(c => c.id === cardId);
    if (cardIndex === -1) return;

    const currentCard = flashcards[cardIndex];
    const updates = calculateNextReview(currentCard, rating);
    const updatedCard: Flashcard = { ...currentCard, ...updates };

    const updatedList = [...flashcards];
    updatedList[cardIndex] = updatedCard;
    setFlashcards(updatedList);
    saveFlashcards(updatedList);

    // Update user stats
    const updatedStats = { ...stats };
    updatedStats.totalCardsReviewed = (updatedStats.totalCardsReviewed || 0) + 1;
    updatedStats.totalStudyMinutes = (updatedStats.totalStudyMinutes || 0) + 2;
    setStats(updatedStats);
    saveStats(updatedStats);

    // Award Gamification Rewards
    awardAction('flashcard');

    if (rating === 'easy') {
      triggerConfetti();
    }
  };

  const recordQuizAttempt = (attempt: QuizAttempt) => {
    saveQuizAttempt(attempt);
    setQuizzes(loadQuizzes());
    setStats(loadStats());
    
    // Award Gamification Rewards
    awardAction('quiz', attempt.percentage);

    if (attempt.percentage >= 80) {
      triggerConfetti();
    }
  };

  const createStudyPlan = (plan: StudyPlan) => {
    const updated = [plan, ...studyPlans];
    setStudyPlans(updated);
    saveStudyPlans(updated);
  };

  const togglePlanTask = (planId: string, dayNumber: number, taskId: string) => {
    const updatedPlans = studyPlans.map(plan => {
      if (plan.id !== planId) return plan;
      return {
        ...plan,
        days: plan.days.map(day => {
          if (day.dayNumber !== dayNumber) return day;
          return {
            ...day,
            tasks: day.tasks.map(task => {
              if (task.id !== taskId) return task;
              return { ...task, completed: !task.completed };
            })
          };
        })
      };
    });
    setStudyPlans(updatedPlans);
    saveStudyPlans(updatedPlans);
  };

  const recordExamSubmission = (exam: ExamPaper) => {
    const updated = [exam, ...exams.filter(e => e.id !== exam.id)];
    setExams(updated);
    saveExams(updated);

    const examPercentage = exam.feedbackReport?.percentage || 75;
    awardAction('exam_complete', examPercentage);

    if (exam.feedbackReport && exam.feedbackReport.percentage >= 70) {
      triggerConfetti();
    }
  };

  const login = (email: string, name?: string, university?: string, major?: string) => {
    const cleanEmail = email?.trim() || 'student@university.edu';
    const cleanName = name?.trim() || cleanEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    const newUser: UserProfile = {
      id: `usr-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      university: university?.trim() || 'Stanford University / IIT Tech',
      major: major?.trim() || 'Computer Science & Engineering',
      semester: 'Semester 5',
      avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(cleanName)}&backgroundColor=ffd5dc,b6e3f4,c0aede,d1d4f9,ffdfbf`,
      joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    };
    saveCurrentUser(newUser);
    setCurrentUser(newUser);
    setActiveTab('dashboard');
    setIsProfileModalOpen(false);
    setIsSettingsModalOpen(false);
    setIsUploadModalOpen(false);
    setIsQuizModalOpen(false);
    setIsExamModalOpen(false);
    setIsExplainModalOpen(false);
    triggerConfetti();
  };

  const loginAsDemo = () => {
    saveCurrentUser(DEMO_USER);
    setCurrentUser(DEMO_USER);
    setActiveTab('dashboard');
    setIsProfileModalOpen(false);
    setIsSettingsModalOpen(false);
    setIsUploadModalOpen(false);
    setIsQuizModalOpen(false);
    setIsExamModalOpen(false);
    setIsExplainModalOpen(false);
    triggerConfetti();
  };

  const logout = () => {
    saveCurrentUser(null);
    setCurrentUser(null);
    setActiveTab('dashboard');
    setIsProfileModalOpen(false);
    setIsSettingsModalOpen(false);
    setIsUploadModalOpen(false);
    setIsQuizModalOpen(false);
    setIsExamModalOpen(false);
    setIsExplainModalOpen(false);
  };

  const currentTier: SubscriptionTier = currentUser?.subscriptionTier || 'pro';

  const upgradeSubscription = (tier: SubscriptionTier) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, subscriptionTier: tier };
    setCurrentUser(updatedUser);
    saveCurrentUser(updatedUser);
    triggerConfetti();
  };

  const updateProfile = (profileData: Partial<UserProfile>) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...profileData };
    setCurrentUser(updated);
    saveCurrentUser(updated);
  };

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    saveSettings(updated);
    if (newSettings.geminiApiKey !== undefined) {
      localStorage.setItem('studymate_gemini_key', newSettings.geminiApiKey);
    }
  };

  return (
    <StudyMateContext.Provider
      value={{
        currentUser,
        currentTier,
        upgradeSubscription,
        isPricingModalOpen,
        setIsPricingModalOpen,
        login,
        loginAsDemo,
        logout,
        updateProfile,
        isProfileModalOpen,
        setIsProfileModalOpen,
        activeTab,
        setActiveTab,
        selectedSubjectId,
        setSelectedSubjectId,
        selectedDocId,
        setSelectedDocId,
        globalSearch,
        setGlobalSearch,
        videoSearchTopic,
        setVideoSearchTopic,
        openVideoLesson,
        isUploadModalOpen,
        setIsUploadModalOpen,
        isQuizModalOpen,
        setIsQuizModalOpen,
        isExamModalOpen,
        setIsExamModalOpen,
        isExplainModalOpen,
        setIsExplainModalOpen,
        explainTopicTarget,
        setExplainTopicTarget,
        isSettingsModalOpen,
        setIsSettingsModalOpen,
        isFlashcardModalOpen,
        setIsFlashcardModalOpen,
        flashcardModalSubjectId,
        setFlashcardModalSubjectId,
        flashcardModalPackTitle,
        setFlashcardModalPackTitle,
        activeToasts,
        dismissToast,
        levelUpCelebration,
        dismissLevelUp,
        addXp,
        awardAction,
        claimQuestReward,
        purchasePerk,
        equipTheme,
        equipFrame,
        subjects,
        documents,
        studyPacks,
        setStudyPacks,
        flashcards,
        quizzes,
        studyPlans,
        exams,
        stats,
        settings,
        addSubject,
        deleteSubject,
        addDocument,
        updateDocument,
        deleteDocument,
        addFlashcards,
        reviewFlashcard,
        recordQuizAttempt,
        createStudyPlan,
        saveStudyPlan: createStudyPlan,
        togglePlanTask,
        recordExamSubmission,
        updateSettings,
        triggerConfetti,
        clearAllData,
      }}
    >
      {children}
    </StudyMateContext.Provider>
  );
};

export const useStudyMate = () => {
  const context = useContext(StudyMateContext);
  if (!context) {
    throw new Error('useStudyMate must be used within a StudyMateProvider');
  }
  return context;
};

