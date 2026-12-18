import app from './app.js';
import { connectDB } from './config/db.js';
import Course from './models/Course.js';
import FlashcardDeck from './models/Flashcard.js';
import User from './models/User.js';
import Note from './models/Note.js';
import { generateEmbedding } from './services/embeddingService.js';
import { getJwtSecret } from './config/env.js';

const PORT = process.env.PORT || 5000;

// Seed initial database items if fresh
const seedInitialData = async () => {
  try {
    const courseCount = await Course.countDocuments();
    if (courseCount === 0) {
      console.log('[Seed] Seeding starter courses...');
      await Course.create([
        { code: 'CS101', title: 'Introduction to Computer Science & Python', department: 'Computer Science', semester: 1, credits: 4, description: 'Foundations of algorithms, Python programming, and computational thinking.' },
        { code: 'CS201', title: 'Data Structures and Algorithms', department: 'Computer Science', semester: 3, credits: 4, description: 'Arrays, Linked Lists, Trees, Graphs, Sorting, Dynamic Programming.' },
        { code: 'CS301', title: 'Operating Systems & System Architecture', department: 'Computer Science', semester: 5, credits: 4, description: 'Processes, Threads, Memory Virtualization, File Systems, Deadlocks.' },
        { code: 'MATH101', title: 'Linear Algebra & Multivariable Calculus', department: 'Mathematics', semester: 1, credits: 4, description: 'Matrices, Eigenvalues, Vector calculus, Partial derivatives, Optimization.' },
        { code: 'EE201', title: 'Digital Electronics & Logic Design', department: 'Electrical Engineering', semester: 3, credits: 4, description: 'Boolean algebra, Karnaugh maps, Sequential and Combinational circuits.' },
        { code: 'ME101', title: 'Engineering Mechanics & Statics', department: 'Mechanical Engineering', semester: 1, credits: 4, description: 'Equilibrium of rigid bodies, trusses, friction, and centroid analysis.' }
      ]);
    }

    const userCount = await User.countDocuments();
    let sampleUser;
    if (userCount === 0) {
      console.log('[Seed] Creating demo mentor account...');
      sampleUser = await User.create({
        name: 'Achintya Anand',
        email: 'achintya@studysync.edu',
        password: 'password123',
        role: 'admin',
        university: 'IIT Roorkee',
        major: 'Computer Science & Engineering',
        reputationPoints: 480,
        streakDays: 14
      });
    } else {
      sampleUser = await User.findOne();
    }

    const noteCount = await Note.countDocuments();
    if (noteCount === 0 && sampleUser) {
      console.log('[Seed] Seeding featured study notes & resources...');
      const sampleNotes = [
        {
          title: 'Complete Dynamic Programming Cheat Sheet & State Formulations',
          courseCode: 'CS201',
          courseTitle: 'Data Structures and Algorithms',
          department: 'Computer Science',
          semester: 3,
          description: 'Comprehensive breakdown of 1D and 2D DP patterns: Knapsack, LCS, LIS, Matrix Chain Multiplication, and Digit DP with memoization examples.',
          content: 'Dynamic programming resolves optimization problems having optimal substructure and overlapping subproblems.\n\nPattern 1: 0/1 Knapsack: dp[i][w] = max(dp[i-1][w], val[i] + dp[i-1][w-wt[i]])\nPattern 2: Longest Common Subsequence: dp[i][j] = dp[i-1][j-1] + 1 if s1[i]==s2[j] else max(dp[i-1][j], dp[i][j-1]).',
          fileType: 'pdf',
          tags: ['algorithms', 'dp', 'competitive-programming', 'interview-prep'],
          author: sampleUser._id,
          upvotesCount: 42,
          viewsCount: 230
        },
        {
          title: 'Operating Systems Quick Revision Notes: Semaphores & Memory Paging',
          courseCode: 'CS301',
          courseTitle: 'Operating Systems & System Architecture',
          department: 'Computer Science',
          semester: 5,
          description: 'Concise summary of synchronization primitives (Mutex vs Semaphore), Banker Algorithm for Deadlock Avoidance, Page Replacement Algorithms (LRU, Optimal).',
          content: 'Critical Section Problem requirements: Mutual Exclusion, Progress, Bounded Waiting.\n\nPaging translates logical addresses into physical frame numbers via Page Table. TLB (Translation Lookaside Buffer) speeds up lookups.',
          fileType: 'pdf',
          tags: ['os', 'concurrency', 'paging', 'deadlocks'],
          author: sampleUser._id,
          upvotesCount: 38,
          viewsCount: 195
        },
        {
          title: 'Eigenvalues, Diagonalization & SVD Guide for Machine Learning',
          courseCode: 'MATH101',
          courseTitle: 'Linear Algebra & Multivariable Calculus',
          department: 'Mathematics',
          semester: 1,
          description: 'Intuitive geometric guide to eigenvectors, symmetric matrix spectral decomposition, and Singular Value Decomposition (SVD) with PCA applications.',
          content: 'A*v = lambda*v where lambda is eigenvalue, v is eigenvector.\n\nSingular Value Decomposition: A = U * Sigma * V^T, decomposing any matrix into rotation, scaling, and rotation.',
          fileType: 'pdf',
          tags: ['math', 'linear-algebra', 'svd', 'machine-learning'],
          author: sampleUser._id,
          upvotesCount: 29,
          viewsCount: 160
        }
      ];

      for (const n of sampleNotes) {
        const textToIndex = `${n.title} ${n.courseCode} ${n.description} ${n.content}`;
        n.embedding = await generateEmbedding(textToIndex);
        await Note.create(n);
      }
    }

    const deckCount = await FlashcardDeck.countDocuments();
    if (deckCount === 0 && sampleUser) {
      console.log('[Seed] Seeding starter flashcards...');
      await FlashcardDeck.create([
        {
          title: 'Algorithms & Complexity Flashcards',
          subject: 'Computer Science',
          courseCode: 'CS201',
          description: 'Spaced repetition deck for Big-O, sorting limits, and graph traversals.',
          isPublic: true,
          createdBy: sampleUser._id,
          cards: [
            { question: 'What is the theoretical lower bound for comparison-based sorting?', answer: 'Omega(n log n) based on decision tree height log2(n!).', mastery: 'mastered' },
            { question: 'What is the time complexity of building a Binary Heap from an array?', answer: 'O(n) using bottom-up heapify.', mastery: 'review' },
            { question: 'What is the difference between Kruskal and Prim minimum spanning tree algorithms?', answer: 'Kruskal adds lowest weight edges globally using Union-Find (O(E log E)). Prim grows a single tree greedily from a vertex using a Priority Queue (O(E log V)).', mastery: 'new' }
          ]
        }
      ]);
    }
  } catch (error) {
    console.warn(`[Seed] Notice: ${error.message}`);
  }
};

// Start Server
const startServer = async () => {
  try {
    getJwtSecret(); // fail fast on missing secret
    await connectDB();
  } catch (error) {
    console.error(`[Startup] ${error.message}`);
    process.exit(1);
  }
  if (process.env.SEED_DEMO === 'true') {
    // Demo data is opt-in only. Never leave SEED_DEMO=true on a public deployment.
    await seedInitialData();
  }

  const server = app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 StudySync Server running on http://localhost:${PORT}`);
    console.log(`📚 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`⚡ API Health: http://localhost:${PORT}/api/health`);
    console.log(`====================================================`);
  });

  process.on('unhandledRejection', (err) => {
    console.error(`[UnhandledRejection] Error: ${err.message}`);
    // Keep server running in development
  });
};

startServer();

export default app;
