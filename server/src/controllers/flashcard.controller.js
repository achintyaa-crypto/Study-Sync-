import FlashcardDeck from '../models/Flashcard.js';
import { isNonEmptyString } from '../utils/validate.js';

const MASTERY_LEVELS = ['new', 'review', 'mastered'];
const MAX_CARDS_PER_DECK = 200;

const canModifyDeck = (deck, user) => deck.createdBy.toString() === user.id || user.role === 'admin';

// Seed default starter flashcard decks if empty
export const seedDefaultDecks = async (userId) => {
  const existing = await FlashcardDeck.countDocuments();
  if (existing === 0) {
    await FlashcardDeck.create([
      {
        title: 'Data Structures & Algorithms Mastery',
        subject: 'Computer Science',
        courseCode: 'CS201',
        description: 'Core concepts, Big-O notations, trees, heaps, and graphs.',
        isPublic: true,
        createdBy: userId,
        cards: [
          { question: 'What is the amortized time complexity of inserting into a Dynamic Array?', answer: 'O(1) amortized, O(n) worst-case when resizing occurs.', mastery: 'mastered' },
          { question: 'What is the difference between BFS and DFS traversal in graphs?', answer: 'BFS explores neighbor by neighbor using a Queue (level-by-level). DFS explores as deep as possible along each branch using a Stack or Recursion.', mastery: 'review' },
          { question: 'What condition causes a Hash Table to degrade to O(n) lookup time?', answer: 'Severe hash collisions chaining all elements into a single bucket/linked list.', mastery: 'new' },
          { question: 'What is the time complexity of QuickSort in the worst case and average case?', answer: 'Average: O(n log n), Worst: O(n^2) when pivot selection is poor.', mastery: 'review' },
          { question: 'How does Dijkstra algorithm find the shortest path in a graph?', answer: 'Using a priority queue to greedily expand the vertex with minimal current distance from source (non-negative weights only).', mastery: 'new' }
        ]
      },
      {
        title: 'Operating Systems & Concurrency',
        subject: 'Computer Science',
        courseCode: 'CS301',
        description: 'Processes, threads, semaphores, paging, and deadlocks.',
        isPublic: true,
        createdBy: userId,
        cards: [
          { question: 'What are the 4 Coffman conditions for a deadlock to occur?', answer: 'Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.', mastery: 'review' },
          { question: 'What is Thrashing in Virtual Memory?', answer: 'When a computer spends more time paging data into/out of swap space than executing instructions.', mastery: 'new' },
          { question: 'Explain the difference between a Process and a Thread.', answer: 'A Process has its own independent address space. Threads within the same process share code, data, and OS resources but have independent call stacks and registers.', mastery: 'mastered' }
        ]
      }
    ]);
  }
};

// @desc    Get flashcard decks (public + user owned)
// @route   GET /api/flashcards
export const getDecks = async (req, res, next) => {
  try {
    const query = req.user
      ? { $or: [{ isPublic: true }, { createdBy: req.user.id }] }
      : { isPublic: true };

    const decks = await FlashcardDeck.find(query)
      .populate('createdBy', 'name avatar university')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: decks.length,
      decks
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new flashcard deck
// @route   POST /api/flashcards
export const createDeck = async (req, res, next) => {
  try {
    const { title, subject, courseCode, description, cards, isPublic } = req.body;

    if (!title || !cards || !Array.isArray(cards) || cards.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Deck title and at least one card are required'
      });
    }

    if (!isNonEmptyString(title, 150)) {
      return res.status(400).json({ success: false, message: 'Deck title must be a string of at most 150 characters' });
    }
    if (cards.length > MAX_CARDS_PER_DECK) {
      return res.status(400).json({ success: false, message: `A deck can hold at most ${MAX_CARDS_PER_DECK} cards` });
    }
    const cleanCards = [];
    for (const card of cards) {
      if (!card || !isNonEmptyString(card.question, 1000) || !isNonEmptyString(card.answer, 2000)) {
        return res.status(400).json({
          success: false,
          message: 'Every card needs a question (max 1000 chars) and an answer (max 2000 chars)'
        });
      }
      if (card.mastery !== undefined && !MASTERY_LEVELS.includes(card.mastery)) {
        return res.status(400).json({ success: false, message: `Card mastery must be one of: ${MASTERY_LEVELS.join(', ')}` });
      }
      cleanCards.push({ question: card.question, answer: card.answer, mastery: card.mastery });
    }
    for (const [label, value, max] of [['subject', subject, 100], ['courseCode', courseCode, 20], ['description', description, 1000]]) {
      if (value !== undefined && value !== '' && !isNonEmptyString(value, max)) {
        return res.status(400).json({ success: false, message: `Invalid ${label}` });
      }
    }
    if (isPublic !== undefined && typeof isPublic !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isPublic must be true or false' });
    }

    const deck = await FlashcardDeck.create({
      title,
      subject: subject || 'General',
      courseCode: courseCode ? courseCode.toUpperCase() : '',
      description: description || '',
      cards: cleanCards,
      isPublic: isPublic !== undefined ? isPublic : true,
      createdBy: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Flashcard deck created',
      deck
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update card mastery in a deck
// @route   PUT /api/flashcards/:deckId/cards/:cardId
export const updateCardMastery = async (req, res, next) => {
  try {
    const { mastery } = req.body;
    if (mastery !== undefined && !MASTERY_LEVELS.includes(mastery)) {
      return res.status(400).json({ success: false, message: `Mastery must be one of: ${MASTERY_LEVELS.join(', ')}` });
    }
    const deck = await FlashcardDeck.findById(req.params.deckId);

    if (!deck) {
      return res.status(404).json({ success: false, message: 'Deck not found' });
    }

    // Ownership check: only the deck owner (or an admin) may change card state.
    if (!canModifyDeck(deck, req.user)) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this deck' });
    }

    const card = deck.cards.id(req.params.cardId);
    if (!card) {
      return res.status(404).json({ success: false, message: 'Card not found in deck' });
    }

    if (mastery) card.mastery = mastery;
    card.reviewCount += 1;

    await deck.save();

    res.status(200).json({
      success: true,
      deck
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete flashcard deck
// @route   DELETE /api/flashcards/:id
export const deleteDeck = async (req, res, next) => {
  try {
    const deck = await FlashcardDeck.findById(req.params.id);
    if (!deck) {
      return res.status(404).json({ success: false, message: 'Deck not found' });
    }

    if (deck.createdBy.toString() !== req.user.id && !['admin', 'moderator'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this deck' });
    }

    await FlashcardDeck.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Flashcard deck deleted'
    });
  } catch (error) {
    next(error);
  }
};
