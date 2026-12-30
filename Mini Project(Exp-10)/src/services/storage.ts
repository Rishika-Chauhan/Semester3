import { 
  Subject, 
  StudyDocument, 
  Flashcard, 
  QuizAttempt, 
  StudyPlan, 
  ExamPaper, 
  UserStats, 
  AppSettings,
  ChatMessage,
  UserProfile,
  StudyPack
} from '../types';
import { chunkDocument } from './rag';
import { DEFAULT_DAILY_QUESTS } from './rewards';

const KEYS = {
  USER: 'studymate_user_v1',
  SUBJECTS: 'studymate_subjects_v1',
  DOCUMENTS: 'studymate_documents_v1',
  FLASHCARDS: 'studymate_flashcards_v1',
  QUIZZES: 'studymate_quizzes_v1',
  PLANS: 'studymate_plans_v1',
  EXAMS: 'studymate_exams_v1',
  STATS: 'studymate_stats_v1',
  SETTINGS: 'studymate_settings_v1',
  CHAT_HISTORY: 'studymate_chat_history_v1',
  STUDY_PACKS: 'studymate_study_packs_v1',
};

export const DEMO_USER: UserProfile = {
  id: 'usr-rishika',
  name: 'Rishika Chauhan',
  email: 'rishika.chauhan@university.edu',
  university: 'Stanford University / IIT Delhi',
  major: 'Computer Science & Engineering',
  semester: 'Semester 5',
  avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Rishika&backgroundColor=ffd5dc,b6e3f4,c0aede,d1d4f9,ffdfbf',
  joinedDate: 'August 2026'
};

// Initial Seed Data matching user's requested dashboard
export const INITIAL_SUBJECTS: Subject[] = [
  {
    id: 'dsa',
    name: 'Data Structures & Algorithms',
    code: 'CS-201',
    icon: '💻',
    color: 'from-blue-600 to-indigo-600',
    progress: 72,
    totalTopics: 18,
    masteredTopics: 13,
    lastActive: 'Today at 10:30 AM',
    description: 'Binary trees, graphs, sorting algorithms, dynamic programming, and complexity.'
  },
  {
    id: 'os',
    name: 'Operating Systems',
    code: 'CS-302',
    icon: '⚙️',
    color: 'from-amber-500 to-orange-600',
    progress: 50,
    totalTopics: 16,
    masteredTopics: 8,
    lastActive: 'Yesterday',
    description: 'Process scheduling, concurrency, deadlocks, memory management, and file systems.'
  },
  {
    id: 'dbms',
    name: 'Database Management Systems',
    code: 'CS-401',
    icon: '🗄️',
    color: 'from-emerald-500 to-teal-600',
    progress: 65,
    totalTopics: 15,
    masteredTopics: 10,
    lastActive: 'Today at 2:15 PM',
    description: 'Relational algebra, SQL, normalization (1NF-BCNF), transactions, and concurrency control.'
  },
  {
    id: 'maths',
    name: 'Engineering Mathematics',
    code: 'MATH-102',
    icon: '📐',
    color: 'from-purple-600 to-pink-600',
    progress: 48,
    totalTopics: 14,
    masteredTopics: 7,
    lastActive: '2 days ago',
    description: 'Linear algebra, calculus, discrete mathematics, and probability distributions.'
  },
  {
    id: 'electronics',
    name: 'Digital Electronics',
    code: 'ECE-105',
    icon: '⚡',
    color: 'from-cyan-500 to-blue-600',
    progress: 81,
    totalTopics: 12,
    masteredTopics: 10,
    lastActive: '3 days ago',
    description: 'Logic gates, Boolean algebra, flip-flops, counters, and Kirchhoff’s circuit laws.'
  },
  {
    id: 'uhv',
    name: 'Universal Human Values',
    code: 'UHV-201',
    icon: '🤝',
    color: 'from-emerald-600 to-teal-600',
    progress: 68,
    totalTopics: 12,
    masteredTopics: 8,
    lastActive: 'Today at 11:45 AM',
    description: 'Self-exploration, harmony in self, human-to-human relationships, society, nature, and professional ethics.'
  }
];

export const CURATED_STUDY_PACKS = [
  {
    id: 'pack-os-master',
    subjectId: 'os',
    title: 'Operating Systems & Concurrency Master Pack',
    code: 'CS-302',
    badge: 'Core CS • 4.9 ★',
    icon: '⚙️',
    color: 'from-amber-500 via-orange-500 to-red-500',
    rating: 4.9,
    studentsCount: 1420,
    description: 'Master Process Synchronization, Coffman Deadlock Conditions, Banker\'s Safety Invariants, and CPU Scheduling algorithms with interactive visual diagrams.',
    keyTopics: [
      'Deadlock Characterization & Prevention',
      'Banker\'s Algorithm & Safe Sequences',
      'Semaphores, Mutex & Critical Sections',
      'CPU Scheduling (Round Robin, SJF, SRTF)',
      'Virtual Memory & Demand Paging'
    ],
    missingTopics: [
      'File System Inodes & VFS Directory Structures',
      'Disk Scheduling Algorithms (SCAN, C-SCAN)',
      'Distributed OS & Network File System (NFS)'
    ],
    docCount: 2,
    flashcardCount: 16,
    quizCount: 12,
    hasExam: true,
    estimatedHours: 8
  },
  {
    id: 'pack-dsa-sprint',
    subjectId: 'dsa',
    title: 'Data Structures, Trees & Algorithms Sprint Pack',
    code: 'CS-201',
    badge: 'FAANG & Exam Ready • 4.8 ★',
    icon: '💻',
    color: 'from-blue-600 via-indigo-600 to-purple-600',
    rating: 4.8,
    studentsCount: 2100,
    description: 'End-to-end algorithmic mastery covering Binary Search Trees, DFS/BFS Graph traversals, Dijkstra\'s algorithm, and Dynamic Programming with Big-O proofs.',
    keyTopics: [
      'Binary Search Trees (BST) & Invariants',
      'Tree Traversals (Inorder, Preorder, Postorder)',
      'Graph Shortest Paths (Dijkstra, BFS/DFS)',
      'Dynamic Programming (0/1 Knapsack, LCS)',
      'Master Theorem & Recurrence Relations'
    ],
    missingTopics: [
      'Red-Black Tree Rotations & Deletions',
      'B+ Tree Indexing & Disk Block Mechanics',
      'Disjoint Set Union (DSU) & Segment Trees'
    ],
    docCount: 2,
    flashcardCount: 18,
    quizCount: 15,
    hasExam: true,
    estimatedHours: 10
  },
  {
    id: 'pack-dbms-architect',
    subjectId: 'dbms',
    title: 'Database Management Systems & SQL Architecture Pack',
    code: 'CS-401',
    badge: 'Backend High-Yield • 4.9 ★',
    icon: '🗄️',
    color: 'from-emerald-500 via-teal-600 to-cyan-600',
    rating: 4.9,
    studentsCount: 980,
    description: 'Comprehensive relational database pack: Normalization (1NF to BCNF), ACID Invariants, Two-Phase Locking (2PL), and Serializability verification.',
    keyTopics: [
      'Relational Algebra & Complex SQL Joins',
      'Functional Dependencies & Normal Forms (1NF-BCNF)',
      'Lossless Join & Dependency Preservation',
      'ACID Transaction Properties & Invariants',
      'Concurrency Control (2PL, Timestamp Ordering)'
    ],
    missingTopics: [
      'Query Execution Cost Optimization Models',
      'Distributed Two-Phase Commit (2PC)',
      'NoSQL Document Stores & CAP Theorem'
    ],
    docCount: 1,
    flashcardCount: 14,
    quizCount: 10,
    hasExam: true,
    estimatedHours: 6
  },
  {
    id: 'pack-uhv-ethics',
    subjectId: 'uhv',
    title: 'Universal Human Values & Professional Ethics Master Pack',
    code: 'UHV-201',
    badge: 'University Core • 4.9 ★',
    icon: '🤝',
    color: 'from-emerald-600 via-teal-600 to-cyan-600',
    rating: 4.9,
    studentsCount: 1850,
    description: 'Master self-exploration, harmony in self and body, trust and respect in relationships, the four orders of nature, and universal human order.',
    keyTopics: [
      'Self-Exploration & Natural Acceptance',
      'Harmony in the Self (I) & Body (Sanyam & Swasthya)',
      '9 Foundational Values in Relationships (Trust & Respect)',
      'Four Orders of Nature & Mutual Fulfillment (Sah-Astitva)',
      'Universal Human Goal & Professional Ethics'
    ],
    missingTopics: [
      'Environmental Impact Assessment Protocols',
      'Whistleblower Protection Frameworks in Industry',
      'Global Human Rights Treaties & Comparative Ethics'
    ],
    docCount: 1,
    flashcardCount: 12,
    quizCount: 15,
    hasExam: true,
    estimatedHours: 6
  }
];

export const SUBSCRIPTION_PLANS = [
  {
    id: 'free' as const,
    name: 'Student Free Tier',
    subtitle: 'Essential AI note grounding and basic spaced repetition.',
    icon: '🌱',
    color: 'from-slate-600 to-slate-800',
    monthlyPrice: 0,
    annualPrice: 0,
    documentLimit: '3 Documents (Up to 10MB)',
    chatQueriesLimit: '25 AI queries / day',
    geminiModel: 'Gemini 3.5 Flash Lite',
    highlightFeatures: [
      '3 PDF/Doc uploads with local vector indexing',
      '25 Daily Grounded AI Tutor queries',
      'Unlimited SM-2 Spaced Repetition Flashcards',
      'Standard 5-Question Multiple Choice Quizzes'
    ],
    features: [
      'Grounded RAG Q&A on uploaded notes',
      'Interactive flashcard reviews',
      'Basic subject progress tracking',
      'Community student forum access'
    ],
    excludedFeatures: [
      'University Mock Exam Simulator',
      'Syllabus Gap & Out-of-Scope Detection',
      '6-Persona Explainer (5yo, FAANG, Prof)',
      'Export to PDF & Markdown'
    ],
    ctaLabel: 'Current Plan'
  },
  {
    id: 'pro' as const,
    name: 'Scholar Pro',
    subtitle: 'The essential package for university midterm & final exam sprints.',
    badge: '🔥 MOST POPULAR FOR SEMESTER FINALS',
    popular: true,
    icon: '⚡',
    color: 'from-indigo-600 via-purple-600 to-pink-500',
    monthlyPrice: 9,
    annualPrice: 7,
    documentLimit: '25 Documents (Up to 50MB)',
    chatQueriesLimit: 'Unlimited Instant Chat',
    geminiModel: 'Gemini 3.7 Flash',
    highlightFeatures: [
      '🔍 Full Syllabus Gap Detection (What\'s NOT in PDF)',
      '🎓 University Exam Simulator (Section A, B, C)',
      '💡 6-Persona "Explain It Better" Multi-Lens Engine',
      '⚡ Unlimited High-Speed Chat powered by Gemini 3.7 Flash'
    ],
    features: [
      'Up to 25 PDFs, slides & textbook chapters',
      'Automated Rubric-based AI exam grading',
      'KaTeX LaTeX mathematical equation rendering',
      'Syntax-highlighted code tracing with Copy Code',
      'Weak concept diagnostics & revision alerts',
      'Export full study summaries to PDF/Markdown'
    ],
    excludedFeatures: [
      'OCR Handwritten Notes Scanner',
      '10 Shared Study Group Seats'
    ],
    ctaLabel: 'Upgrade to Scholar Pro'
  },
  {
    id: 'elite' as const,
    name: 'Mastery Elite',
    subtitle: 'For top rankers, competitive GATE/GRE prep, and FAANG placements.',
    badge: '🏆 TOP RANKER & PLACEMENT READY',
    icon: '💎',
    color: 'from-amber-500 via-orange-500 to-rose-600',
    monthlyPrice: 19,
    annualPrice: 15,
    documentLimit: 'Unlimited Documents (No Size Limit)',
    chatQueriesLimit: 'Unlimited Deep Reasoning',
    geminiModel: 'Gemini 2.5 Pro & 3.7 Flash',
    highlightFeatures: [
      '🧠 Deep Reasoning & Proofs with Gemini 2.5 Pro',
      '💼 FAANG Technical Interview & Code Walkthrough Mode',
      '📸 OCR Scanner for Handwritten Professor Notes & Whiteboards',
      '📅 Dynamic Multi-Week Adaptive AI Study Roadmap'
    ],
    features: [
      'Unlimited documents, textbooks, and past papers',
      'Step-by-step mathematical derivation assistant',
      'Priority AI generation with 0ms queue latency',
      'Audio Voice Explanations & Podcast revision clips',
      'Personalized university semester timetable sync',
      'Direct 1-on-1 AI exam strategy coaching'
    ],
    excludedFeatures: [
      '10 Shared Cohort Seats'
    ],
    ctaLabel: 'Upgrade to Mastery Elite'
  },
  {
    id: 'campus' as const,
    name: 'Campus Team / Lab Pack',
    subtitle: 'For university study circles, student labs, and department cohorts.',
    badge: '👥 STUDY GROUPS & PROFESSORS',
    icon: '🏛️',
    color: 'from-emerald-600 via-teal-600 to-cyan-600',
    monthlyPrice: 49,
    annualPrice: 39,
    documentLimit: 'Unlimited Shared Library',
    chatQueriesLimit: 'Unlimited Shared Queries',
    geminiModel: 'Gemini 3.7 Flash + 2.5 Pro Dedicated',
    highlightFeatures: [
      '👥 10 Shared Student Seats with synchronized study plans',
      '📚 Centralized Collaborative Knowledge & PDF Base',
      '⚔️ Group Mock Exam Battles & Peer Leaderboards',
      '🧑‍🏫 Custom Professor Rubrics & TA Grading Templates'
    ],
    features: [
      'Cohort-wide weak-area heatmaps & analytics',
      'Custom university grading criteria upload',
      'Bring Your Own Enterprise Gemini API Key',
      'University Single Sign-On (SSO) integration',
      'Dedicated academic success mentor support',
      'Full FERPA and data privacy compliance'
    ],
    ctaLabel: 'Activate Campus Pack'
  }
];

export const INITIAL_DOCUMENTS: StudyDocument[] = [
  {
    id: 'doc-os-unit2',
    subjectId: 'os',
    title: 'Operating_System_Unit_2_Deadlocks_Scheduling.pdf',
    fileName: 'Operating_System_Unit_2_Deadlocks_Scheduling.pdf',
    fileType: 'pdf',
    fileSize: 2450000,
    uploadedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    pageCount: 14,
    summary: `# Executive Summary: Operating Systems Concurrency & Deadlocks\n\nThis unit covers process synchronization, CPU scheduling algorithms, and deadlock mitigation. The central problem of concurrency is managing race conditions on shared memory without inducing deadlock or starvation.\n\n### Key Takeaways:\n- **Deadlock Characterization**: Requires all 4 Coffman conditions simultaneously: Mutual Exclusion, Hold & Wait, No Preemption, and Circular Wait.\n- **Banker's Algorithm**: Tests whether granting a resource request leaves the state vector $\\text{Available} \\ge \\text{Need}_i$.\n- **Belady's Anomaly**: Observed in FIFO page replacement where more frames yield more faults.`,
    topics: ['Process Synchronization', 'CPU Scheduling (FCFS, SJF, RR)', 'Deadlock Characterization', 'Banker\'s Algorithm', 'Virtual Memory Paging'],
    missingTopics: [
      'File Systems & Directory Inodes (VFS)',
      'Disk Scheduling Algorithms (SCAN, C-SCAN, LOOK)',
      'Page Replacement In-Depth (LRU, Optimal vs FIFO)',
      'Inter-Process Communication (Pipes, Sockets, Shared Memory)',
      'System Security & Access Control Matrices (ACL)'
    ],
    syllabusGaps: [
      'Unit 4: File Systems & Storage Management',
      'Unit 5: Mass-Storage Structure & I/O Systems',
      'POSIX Threads and Concurrency Libraries'
    ],
    definitions: [
      { term: 'Deadlock', definition: 'A state where each member in a group of processes is permanently blocked waiting for resources held by another process in the same group.', context: 'Resource Allocation' },
      { term: 'Critical Section', definition: 'A region of code requiring exclusive access to prevent race conditions across concurrent threads.', context: 'Process Synchronization' },
      { term: 'Counting Semaphore', definition: 'An integer variable used for signaling and controlling access to finite instances of a resource.', context: 'Concurrency' }
    ],
    formulas: [
      { name: 'Turnaround Time Formula', latex: 'TAT = \\text{Completion Time} - \\text{Arrival Time}', description: 'Measures total time spent in system.' },
      { name: 'Waiting Time Formula', latex: 'WT = TAT - \\text{Burst Time}', description: 'Time spent idling in ready queue.' },
      { name: 'Banker\'s Need Matrix', latex: '\\text{Need}[i,j] = \\text{Max}[i,j] - \\text{Alloc}[i,j]', description: 'Calculates remaining claim per process.' }
    ],
    rawText: `Operating Systems Unit 2: Process Scheduling, Concurrency, and Deadlock Management.
Deadlocks require 4 conditions: Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait.
CPU Scheduling algorithms include Round Robin with time quantum q, Shortest Job First, and Priority Scheduling.
Banker's Algorithm uses Available vector, Max matrix, Allocation matrix, and Need matrix to ensure system safety.`,
    chunks: [],
    flashcardIds: ['fc-1', 'fc-2', 'fc-3'],
    status: 'ready'
  },
  {
    id: 'doc-dsa-trees',
    subjectId: 'dsa',
    title: 'Data_Structures_Binary_Trees_Traversals.pdf',
    fileName: 'Data_Structures_Binary_Trees_Traversals.pdf',
    fileType: 'pdf',
    fileSize: 1890000,
    uploadedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    pageCount: 18,
    summary: `# Executive Summary: Binary Trees & Balanced Search Trees\n\nCovers fundamental tree representations, recursive traversals, Binary Search Tree (BST) invariants, and AVL self-balancing rotations.\n\n### Key Highlights:\n- **Inorder Traversal**: Left -> Root -> Right yields strictly sorted order on BSTs.\n- **AVL Trees**: Maintain balance factor $\\in \\{-1, 0, +1\\}$ with $O(\\log n)$ worst-case search.`,
    topics: ['Binary Tree Basics', 'Tree Traversals (Inorder, Preorder, Postorder)', 'Binary Search Trees', 'AVL Rotations (LL, RR, LR, RL)', 'B-Trees'],
    missingTopics: [
      'Graph Algorithms (Dijkstra, Bellman-Ford, BFS, DFS)',
      'Dynamic Programming (0/1 Knapsack, LCS, Matrix Chain)',
      'Red-Black Tree Rotations & Color Balancing',
      'Hashing Collision Handling (Linear Probing, Chaining)',
      'Disjoint Set Union (DSU) & Segment Trees'
    ],
    syllabusGaps: [
      'Unit 3: Graph Theory & Shortest Path Networks',
      'Unit 4: Dynamic Programming & Greedy Paradigms',
      'Unit 5: Advanced String Match Algorithms & Tries'
    ],
    definitions: [
      { term: 'Binary Search Tree', definition: 'A binary tree where left descendants are strictly less than root, and right descendants are strictly greater.', context: 'Trees' },
      { term: 'Balance Factor', definition: 'The difference between the height of the left subtree and the height of the right subtree: Height(L) - Height(R).', context: 'AVL Trees' }
    ],
    formulas: [
      { name: 'Maximum Nodes in Binary Tree', latex: 'N_{max} = 2^{h+1} - 1', description: 'Where h is the zero-indexed height of the tree.' },
      { name: 'AVL Height Bound', latex: 'h < 1.44 \\log_2(n + 2) - 0.328', description: 'Guarantees logarithmic height and O(log n) lookups.' }
    ],
    rawText: `Data Structures: Trees and Traversals.
Inorder traversal visits Root -> Left -> Right for preorder, and Left -> Root -> Right for Inorder.
AVL trees perform Single Rotations (LL, RR) and Double Rotations (LR, RL) to restore balance factor within {-1, 0, 1}.`,
    chunks: [],
    flashcardIds: ['fc-4', 'fc-5', 'fc-6'],
    status: 'ready'
  },
  {
    id: 'doc-dbms-norm',
    subjectId: 'dbms',
    title: 'Database_Systems_Normalization_Transactions.pdf',
    fileName: 'Database_Systems_Normalization_Transactions.pdf',
    fileType: 'pdf',
    fileSize: 2150000,
    uploadedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    pageCount: 16,
    summary: `# Executive Summary: Relational Schema Normalization & ACID Transactions\n\nCovers relational database design theory, functional dependency closures, 1NF, 2NF, 3NF, and Boyce-Codd Normal Form (BCNF), along with transaction ACID properties and Strict Two-Phase Locking (2PL).\n\n### Key Highlights:\n- **3NF vs BCNF**: BCNF requires that for every $X \\to Y$, $X$ must be a superkey. 3NF allows $Y$ to be a prime attribute.\n- **ACID Invariants**: Atomicity, Consistency, Isolation, and Durability ensure transaction reliability.`,
    topics: ['Functional Dependencies', '1NF, 2NF, 3NF & BCNF', 'Lossless Decomposition', 'ACID Properties', 'Two-Phase Locking (2PL)'],
    missingTopics: [
      'Query Optimization Cost Models & Execution Plans',
      'Distributed Two-Phase Commit (2PC Protocol)',
      'NoSQL Document Databases & CAP Theorem',
      'B+ Tree Index Page Splitting & Merging'
    ],
    syllabusGaps: [
      'Unit 4: Query Processing & Physical Optimization',
      'Unit 5: Distributed Databases & NoSQL Architecture'
    ],
    definitions: [
      { term: 'BCNF (Boyce-Codd Normal Form)', definition: 'A relational schema is in BCNF if for every non-trivial functional dependency X -> Y, X is a superkey.', context: 'Relational Design' },
      { term: 'Two-Phase Locking (2PL)', definition: 'A concurrency control protocol requiring transactions to acquire all locks during a growing phase before releasing any lock in a shrinking phase.', context: 'Transactions' },
      { term: 'Lossless-Join Decomposition', definition: 'A decomposition of relation R into R1 and R2 is lossless if the natural join of R1 and R2 yields exactly the original relation R.', context: 'Normalization' }
    ],
    formulas: [
      { name: 'Lossless Join Condition', latex: 'R_1 \\cap R_2 \\to R_1 \\quad \\text{or} \\quad R_1 \\cap R_2 \\to R_2', description: 'The intersection of decomposed relations must functionally determine at least one relation.' },
      { name: 'Armstrong\'s Axiom: Transitivity', latex: 'X \\to Y \\land Y \\to Z \\implies X \\to Z', description: 'Fundamental inference rule for functional dependency closures.' }
    ],
    rawText: `Database Management Systems: Normalization and Transactions.
Functional dependencies X -> Y describe constraints where X uniquely determines Y.
Normal forms: 1NF eliminates repeating groups. 2NF removes partial dependencies. 3NF removes transitive dependencies. BCNF ensures every determinant is a candidate key.
Transactions require ACID properties: Atomicity, Consistency, Isolation, Durability. Strict 2PL prevents cascading rollbacks.`,
    chunks: [],
    flashcardIds: ['fc-7', 'fc-8', 'fc-9'],
    status: 'ready'
  },
  {
    id: 'doc-uhv-unit1',
    subjectId: 'uhv',
    title: 'Universal_Human_Values_Harmony_Relationships.pdf',
    fileName: 'Universal_Human_Values_Harmony_Relationships.pdf',
    fileType: 'pdf',
    fileSize: 1750000,
    uploadedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    pageCount: 16,
    summary: `# Executive Summary: Universal Human Values & Professional Ethics\n\nThis course material focuses on understanding human reality through self-exploration, distinguishing between needs of the Self ('I') and Body, establishing harmony in human relationships through foundational values like Trust and Respect, and recognizing human interconnectedness across the four orders of Nature.\n\n### Key Takeaways:\n- **Self-Exploration**: Process of verifying proposals on the basis of Natural Acceptance and Experiential Validation.\n- **Harmony in Self ('I') vs Body**: Needs of Self are qualitative and continuous (Happiness, Trust, Respect); needs of Body are quantitative and temporary.\n- **Foundational Values in Relationships**: Trust (Vishwas) is the foundational value; Respect (Samman) is Right Evaluation.\n- **Human Goal (Manav Lakshya)**: Right Understanding (Samadhan) in Self, Prosperity (Samridhi) in Family, Fearlessness (Abhaya) in Society, Co-existence (Sah-astitva) in Nature.`,
    topics: ['Self-Exploration & Natural Acceptance', 'Harmony in Self and Body', 'Values in Relationships (Trust & Respect)', 'Four Orders of Nature', 'Universal Human Goal & Ethics'],
    missingTopics: [
      'Comprehensive Case Studies on Environmental Sustainability',
      'Comparative Philosophy and Modern Sociological Frameworks',
      'Corporate Governance & Whistleblower Ethics Policies'
    ],
    syllabusGaps: [
      'Unit 4: Global Harmony & Universal Human Order',
      'Unit 5: Holistic Technologies and Production Systems'
    ],
    definitions: [
      { term: 'Natural Acceptance', definition: 'The innate, invariant inner compass present in every human being that intuitively discerns what is naturally fulfilling, universal, and harmonious.', context: 'Self-Exploration' },
      { term: 'Trust (Vishwas)', definition: 'The foundational value in relationships; the assurance that the other person genuinely intends my happiness and prosperity.', context: 'Relationships' },
      { term: 'Respect (Samman)', definition: 'Right evaluation (Samyak Moolyankan) of another person without over-evaluation, under-evaluation, or otherwise-evaluation.', context: 'Relationships' },
      { term: 'Sanyam (Self-Regulation)', definition: 'The feeling of responsibility in the Self for nurturing, protecting, and rightly utilizing the Body.', context: 'Harmony in Body' }
    ],
    formulas: [
      { name: 'Mutual Happiness (Ubhay-Tripti)', latex: '\\text{Right Understanding} + \\text{Relationship} \\longrightarrow \\text{Mutual Happiness}', description: 'Fulfillment in human relationships through right understanding.' },
      { name: 'Mutual Prosperity (Ubhay-Samridhi)', latex: '\\text{Right Understanding} + \\text{Physical Facilities} \\longrightarrow \\text{Mutual Prosperity}', description: 'Correct assessment of physical needs leading to abundance without exploitation.' }
    ],
    rawText: `Universal Human Values and Professional Ethics: Harmony in Self, Family, Society, and Nature.
Self-Exploration is the process of dialog between 'what I am' and 'what is naturally acceptable to me'.
Needs of the Self ('I') are qualitative and continuous (Happiness, Peace, Respect), while needs of the Body are quantitative and temporary (Food, Clothing, Shelter).
Sanyam is the feeling of responsibility in the Self for nurturing, protecting, and rightly utilizing the Body, leading to Swasthya (Health).
Foundational value in human relationship is Trust (Vishwas), which is the assurance of intention. Respect (Samman) is right evaluation.
The four orders of nature are Material Order, Plant Order, Animal Order, and Human Order, participating in mutual fulfillment (Sah-Astitva).`,
    chunks: [],
    flashcardIds: ['fc-uhv-1', 'fc-uhv-2', 'fc-uhv-3'],
    status: 'ready'
  }
];

// Initialize chunks for sample documents with rich metadata
INITIAL_DOCUMENTS.forEach(doc => {
  doc.chunks = chunkDocument(doc.rawText, doc.id, {
    docTitle: doc.title,
    fileName: doc.fileName,
    subjectId: doc.subjectId,
    sourceType: doc.fileType
  });
});

export const INITIAL_FLASHCARDS: Flashcard[] = [
  {
    id: 'fc-1',
    docId: 'doc-os-unit2',
    subjectId: 'os',
    topic: 'Deadlocks',
    front: 'What are the 4 Coffman conditions required for a Deadlock to occur?',
    back: '1. Mutual Exclusion\n2. Hold and Wait\n3. No Preemption\n4. Circular Wait',
    repetitionNumber: 2,
    intervalDays: 3,
    easeFactor: 2.5,
    nextReviewDate: new Date(Date.now() + 86400000).toISOString(),
    masteryScore: 65,
    state: 'review'
  },
  {
    id: 'fc-2',
    docId: 'doc-os-unit2',
    subjectId: 'os',
    topic: 'Deadlock Avoidance',
    front: 'What is the purpose of Banker\'s Algorithm?',
    back: 'It avoids deadlocks by simulating the allocation of predetermined maximum possible resources and ensuring a "Safe Sequence" always exists before granting a request.',
    repetitionNumber: 1,
    intervalDays: 1,
    easeFactor: 2.3,
    nextReviewDate: new Date().toISOString(),
    masteryScore: 40,
    state: 'learning'
  },
  {
    id: 'fc-3',
    docId: 'doc-os-unit2',
    subjectId: 'os',
    topic: 'Virtual Memory',
    front: 'What is Belady\'s Anomaly in Page Replacement?',
    back: 'The phenomenon where increasing the number of allocated page frames results in an INCREASE in page faults. It occurs in FIFO page replacement.',
    repetitionNumber: 3,
    intervalDays: 6,
    easeFactor: 2.6,
    nextReviewDate: new Date(Date.now() + 86400000 * 2).toISOString(),
    masteryScore: 85,
    state: 'mastered'
  },
  {
    id: 'fc-4',
    docId: 'doc-dsa-trees',
    subjectId: 'dsa',
    topic: 'Tree Traversals',
    front: 'Which traversal of a Binary Search Tree (BST) produces keys in ascending sorted order?',
    back: 'Inorder Traversal (Left Subtree -> Root -> Right Subtree).',
    repetitionNumber: 4,
    intervalDays: 12,
    easeFactor: 2.7,
    nextReviewDate: new Date(Date.now() + 86400000 * 5).toISOString(),
    masteryScore: 95,
    state: 'mastered'
  },
  {
    id: 'fc-5',
    docId: 'doc-dsa-trees',
    subjectId: 'dsa',
    topic: 'AVL Trees',
    front: 'What is the maximum allowed balance factor for any node in an AVL Tree?',
    back: 'Balance Factor = Height(Left) - Height(Right) must be in {-1, 0, +1}. If it reaches ±2, rotation is triggered.',
    repetitionNumber: 2,
    intervalDays: 2,
    easeFactor: 2.4,
    nextReviewDate: new Date().toISOString(),
    masteryScore: 60,
    state: 'learning'
  },
  {
    id: 'fc-6',
    docId: 'doc-dsa-trees',
    subjectId: 'dsa',
    topic: 'Sorting Algorithms',
    front: 'What is the worst-case time complexity of QuickSort and how can it be mitigated?',
    back: 'Worst case is O(n²) when the pivot is consistently the smallest or largest element. Mitigated using Randomized Pivot selection or Median-of-Three.',
    repetitionNumber: 3,
    intervalDays: 7,
    easeFactor: 2.5,
    nextReviewDate: new Date(Date.now() + 86400000 * 3).toISOString(),
    masteryScore: 80,
    state: 'mastered'
  },
  {
    id: 'fc-uhv-1',
    docId: 'doc-uhv-unit1',
    subjectId: 'uhv',
    topic: 'Self-Exploration',
    front: 'What is the primary method of Self-Exploration in Universal Human Values?',
    back: 'Verifying proposals on the basis of one\'s innate Natural Acceptance and validating them through experiential living.',
    repetitionNumber: 2,
    intervalDays: 2,
    easeFactor: 2.5,
    nextReviewDate: new Date().toISOString(),
    masteryScore: 75,
    state: 'review'
  },
  {
    id: 'fc-uhv-2',
    docId: 'doc-uhv-unit1',
    subjectId: 'uhv',
    topic: 'Values in Relationships',
    front: 'What is the foundational value (Aadhar Moolya) in human-to-human relationships?',
    back: 'Trust (Vishwas) — the assurance that the other person naturally intends my happiness and prosperity.',
    repetitionNumber: 3,
    intervalDays: 5,
    easeFactor: 2.6,
    nextReviewDate: new Date(Date.now() + 86400000 * 2).toISOString(),
    masteryScore: 85,
    state: 'mastered'
  },
  {
    id: 'fc-uhv-3',
    docId: 'doc-uhv-unit1',
    subjectId: 'uhv',
    topic: 'Harmony in Nature',
    front: 'What are the 4 Orders of Nature and their relationship?',
    back: '1. Material Order\n2. Plant Order\n3. Animal Order\n4. Human Order\nThey exist in mutual fulfillment (Parasparikta) and Co-existence (Sah-Astitva).',
    repetitionNumber: 1,
    intervalDays: 1,
    easeFactor: 2.3,
    nextReviewDate: new Date().toISOString(),
    masteryScore: 50,
    state: 'learning'
  }
];

export const INITIAL_USER_STATS: UserStats = {
  streakDays: 4,
  lastStudyDate: new Date().toISOString(),
  totalStudyMinutes: 340,
  totalCardsReviewed: 48,
  quizzesCompleted: 6,
  averageQuizScore: 78,
  subjectMastery: {
    dsa: 72,
    os: 50,
    maths: 48,
    electronics: 81,
    uhv: 68
  },
  weakTopics: ['AVL Trees Rotations', 'Deadlock Detection Algorithms', 'Kirchhoff\'s Mesh Analysis'],
  strongTopics: ['Tree Traversals', 'Binary Search', 'Logic Gates'],
  aiDailyRecommendation: {
    subject: 'Operating Systems',
    topic: 'Deadlocks & Banker\'s Algorithm',
    message: '⚠️ Your performance in Operating Systems is 23% lower than your average. Recommended: Study Deadlocks → Take 5-question quiz → Review flashcards.',
    actionType: 'quiz',
    targetId: 'os'
  },
  xp: 1450,
  level: 4,
  levelTitle: 'Sprint Scholar',
  gems: 380,
  streakShields: 1,
  unlockedBadgeIds: ['habit-streak-3', 'quiz-first', 'quiz-ace', 'doc-first', 'explorer-yt'],
  unlockedPerkIds: ['theme-midnight'],
  equippedTheme: 'default',
  equippedFrame: 'none',
  league: 'Diamond League',
  dailyQuests: DEFAULT_DAILY_QUESTS,
  recentXpGains: []
};

export const INITIAL_SETTINGS: AppSettings = {
  geminiApiKey: '',
  model: 'gemini-2.5-flash',
  useOfflineDemoMode: true,
  soundEnabled: true,
  theme: 'light'
};

// Storage helper functions
export function loadSubjects(): Subject[] {
  try {
    const data = localStorage.getItem(KEYS.SUBJECTS);
    if (!data) {
      saveSubjects(INITIAL_SUBJECTS);
      return INITIAL_SUBJECTS;
    }
    const parsed: Subject[] = JSON.parse(data);
    const existingIds = new Set(parsed.map(s => s.id));
    const missing = INITIAL_SUBJECTS.filter(s => !existingIds.has(s.id));
    if (missing.length > 0) {
      const merged = [...parsed, ...missing];
      saveSubjects(merged);
      return merged;
    }
    return parsed;
  } catch (e) {
    return INITIAL_SUBJECTS;
  }
}

export function saveSubjects(subjects: Subject[]) {
  localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(subjects));
}

export function loadDocuments(): StudyDocument[] {
  try {
    const data = localStorage.getItem(KEYS.DOCUMENTS);
    if (!data) {
      saveDocuments(INITIAL_DOCUMENTS);
      return INITIAL_DOCUMENTS;
    }
    const parsed: StudyDocument[] = JSON.parse(data);
    const existingIds = new Set(parsed.map(d => d.id));
    const missing = INITIAL_DOCUMENTS.filter(d => !existingIds.has(d.id));
    if (missing.length > 0) {
      const merged = [...parsed, ...missing];
      saveDocuments(merged);
      return merged;
    }
    return parsed;
  } catch (e) {
    return INITIAL_DOCUMENTS;
  }
}

export function saveDocuments(docs: StudyDocument[]) {
  localStorage.setItem(KEYS.DOCUMENTS, JSON.stringify(docs));
}

export function loadFlashcards(): Flashcard[] {
  try {
    const data = localStorage.getItem(KEYS.FLASHCARDS);
    if (!data) {
      saveFlashcards(INITIAL_FLASHCARDS);
      return INITIAL_FLASHCARDS;
    }
    const parsed: Flashcard[] = JSON.parse(data);
    const existingIds = new Set(parsed.map(f => f.id));
    const missing = INITIAL_FLASHCARDS.filter(f => !existingIds.has(f.id));
    if (missing.length > 0) {
      const merged = [...parsed, ...missing];
      saveFlashcards(merged);
      return merged;
    }
    return parsed;
  } catch (e) {
    return INITIAL_FLASHCARDS;
  }
}

export function saveFlashcards(cards: Flashcard[]) {
  localStorage.setItem(KEYS.FLASHCARDS, JSON.stringify(cards));
}

export function loadQuizzes(): QuizAttempt[] {
  try {
    const data = localStorage.getItem(KEYS.QUIZZES);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

export function saveQuizAttempt(attempt: QuizAttempt) {
  const current = loadQuizzes();
  const updated = [attempt, ...current];
  localStorage.setItem(KEYS.QUIZZES, JSON.stringify(updated));

  // Update user stats
  const stats = loadStats();
  stats.quizzesCompleted += 1;
  const totalScore = updated.reduce((acc, q) => acc + q.percentage, 0);
  stats.averageQuizScore = Math.round(totalScore / updated.length);

  // Update mastery
  const subjAttempts = updated.filter(q => q.subjectId === attempt.subjectId);
  const subjAvg = Math.round(subjAttempts.reduce((a, b) => a + b.percentage, 0) / subjAttempts.length);
  stats.subjectMastery[attempt.subjectId] = subjAvg;

  // Track weak topics
  if (attempt.diagnostics.weakAreas && attempt.diagnostics.weakAreas.length > 0) {
    stats.weakTopics = Array.from(new Set([...attempt.diagnostics.weakAreas, ...stats.weakTopics])).slice(0, 5);
  }

  saveStats(stats);
}

export function loadStudyPlans(): StudyPlan[] {
  try {
    const data = localStorage.getItem(KEYS.PLANS);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

export function saveStudyPlans(plans: StudyPlan[]) {
  localStorage.setItem(KEYS.PLANS, JSON.stringify(plans));
}

export function loadExams(): ExamPaper[] {
  try {
    const data = localStorage.getItem(KEYS.EXAMS);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

export function saveExams(exams: ExamPaper[]) {
  localStorage.setItem(KEYS.EXAMS, JSON.stringify(exams));
}

export function loadStats(): UserStats {
  try {
    const data = localStorage.getItem(KEYS.STATS);
    if (!data) {
      saveStats(INITIAL_USER_STATS);
      return INITIAL_USER_STATS;
    }
    const parsed = JSON.parse(data);
    const merged: UserStats = {
      ...INITIAL_USER_STATS,
      ...parsed,
      subjectMastery: { ...INITIAL_USER_STATS.subjectMastery, ...(parsed.subjectMastery || {}) },
      unlockedBadgeIds: parsed.unlockedBadgeIds && parsed.unlockedBadgeIds.length > 0 
        ? parsed.unlockedBadgeIds 
        : INITIAL_USER_STATS.unlockedBadgeIds,
      unlockedPerkIds: parsed.unlockedPerkIds && parsed.unlockedPerkIds.length > 0
        ? parsed.unlockedPerkIds
        : INITIAL_USER_STATS.unlockedPerkIds,
      dailyQuests: parsed.dailyQuests && parsed.dailyQuests.length > 0
        ? parsed.dailyQuests
        : DEFAULT_DAILY_QUESTS,
      xp: typeof parsed.xp === 'number' ? parsed.xp : INITIAL_USER_STATS.xp,
      gems: typeof parsed.gems === 'number' ? parsed.gems : INITIAL_USER_STATS.gems,
      level: typeof parsed.level === 'number' ? parsed.level : INITIAL_USER_STATS.level,
      streakShields: typeof parsed.streakShields === 'number' ? parsed.streakShields : INITIAL_USER_STATS.streakShields,
      equippedTheme: parsed.equippedTheme || INITIAL_USER_STATS.equippedTheme,
      equippedFrame: parsed.equippedFrame || INITIAL_USER_STATS.equippedFrame,
      league: parsed.league || INITIAL_USER_STATS.league
    };
    return merged;
  } catch (e) {
    return INITIAL_USER_STATS;
  }
}

export function saveStats(stats: UserStats) {
  localStorage.setItem(KEYS.STATS, JSON.stringify(stats));
}

export function loadSettings(): AppSettings {
  try {
    const data = localStorage.getItem(KEYS.SETTINGS);
    if (!data) {
      saveSettings(INITIAL_SETTINGS);
      return INITIAL_SETTINGS;
    }
    return JSON.parse(data);
  } catch (e) {
    return INITIAL_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings) {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function loadChatHistory(docId?: string, subjectId?: string): ChatMessage[] {
  try {
    const key = docId ? `${KEYS.CHAT_HISTORY}_${docId}` : `${KEYS.CHAT_HISTORY}_${subjectId || 'global'}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

export function saveChatHistory(messages: ChatMessage[], docId?: string, subjectId?: string) {
  const key = docId ? `${KEYS.CHAT_HISTORY}_${docId}` : `${KEYS.CHAT_HISTORY}_${subjectId || 'global'}`;
  localStorage.setItem(key, JSON.stringify(messages));
}

export function loadCurrentUser(): UserProfile | null {
  try {
    const data = localStorage.getItem(KEYS.USER);
    if (data === 'logged_out') return null;
    if (!data) return DEMO_USER; // Default to demo profile on first visit
    const parsed: UserProfile = JSON.parse(data);
    // If user has old unsplash photo or missing avatar, upgrade to cute cartoon avatar
    if (parsed && (parsed.avatar?.includes('unsplash.com') || !parsed.avatar)) {
      parsed.avatar = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(parsed.name || 'Rishika')}&backgroundColor=ffd5dc,b6e3f4,c0aede,d1d4f9,ffdfbf`;
      saveCurrentUser(parsed);
    }
    return parsed;
  } catch (e) {
    return null;
  }
}

export function saveCurrentUser(user: UserProfile | null) {
  if (user) {
    localStorage.setItem(KEYS.USER, JSON.stringify(user));
  } else {
    localStorage.setItem(KEYS.USER, 'logged_out');
  }
}

export function loadStudyPacks(): StudyPack[] {
  try {
    const data = localStorage.getItem(KEYS.STUDY_PACKS);
    if (!data) {
      saveStudyPacks(CURATED_STUDY_PACKS as StudyPack[]);
      return CURATED_STUDY_PACKS as StudyPack[];
    }
    return JSON.parse(data);
  } catch (e) {
    return CURATED_STUDY_PACKS as StudyPack[];
  }
}

export function saveStudyPacks(packs: StudyPack[]) {
  localStorage.setItem(KEYS.STUDY_PACKS, JSON.stringify(packs));
}

/**
 * Dynamically synthesizes a complete StudyPack bundle whenever notes are uploaded or updated.
 */
export function generateStudyPackFromDocument(
  doc: StudyDocument,
  subjectName: string
): StudyPack {
  const iconMap: { [key: string]: string } = {
    os: '⚙️',
    dsa: '💻',
    dbms: '🗄️',
    cn: '🌐',
    math: '📐',
    ai: '🤖'
  };

  const colorMap: { [key: string]: string } = {
    os: 'from-amber-500 via-orange-500 to-red-500',
    dsa: 'from-blue-600 via-indigo-600 to-purple-600',
    dbms: 'from-emerald-500 via-teal-600 to-cyan-600',
    cn: 'from-cyan-500 via-sky-600 to-blue-600',
    math: 'from-pink-500 via-rose-600 to-purple-600',
    ai: 'from-violet-600 via-purple-600 to-indigo-600'
  };

  const keyTopics = (doc.topics && doc.topics.length > 0)
    ? doc.topics.slice(0, 5)
    : ['Core Principles', 'Foundational Concepts', 'Terminology & Definitions'];

  const missingTopics = (doc.missingTopics && doc.missingTopics.length > 0)
    ? doc.missingTopics.slice(0, 3)
    : ['Advanced Engineering Edge Cases', 'Standard Exam Problem Variants'];

  return {
    id: `pack-doc-${doc.id}`,
    docId: doc.id,
    isCustom: true,
    subjectId: doc.subjectId,
    title: `${doc.title} Smart Mastery Pack`,
    code: subjectName.substring(0, 3).toUpperCase() + '-NOTE',
    badge: '✨ Note-Grounded • Auto-Generated',
    icon: iconMap[doc.subjectId] || '📄',
    color: colorMap[doc.subjectId] || 'from-indigo-600 via-purple-600 to-pink-600',
    rating: 5.0,
    studentsCount: 1,
    description: doc.summary 
      ? doc.summary.slice(0, 160) + '...' 
      : `Personalized AI study pack generated directly from your uploaded notes "${doc.title}". Contains high-yield SM-2 flashcards, practice questions, and syllabus gap analysis.`,
    keyTopics,
    missingTopics,
    docCount: 1,
    flashcardCount: doc.flashcardIds?.length || 8,
    quizCount: doc.questions?.length || 6,
    hasExam: true,
    estimatedHours: Math.max(2, Math.ceil((doc.rawText?.length || 1000) / 3000))
  };
}

export function clearAllData() {
  Object.values(KEYS).forEach(k => {
    localStorage.removeItem(k);
  });
  localStorage.removeItem('studymate_gemini_key');
}


