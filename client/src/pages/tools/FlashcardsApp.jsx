import React, { useState } from 'react';
import { Sparkles, RotateCw, CheckCircle, AlertCircle, Plus, Shuffle, ArrowLeft, ArrowRight } from 'lucide-react';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';

const DEFAULT_DECKS = [
  {
    id: 'dsa',
    title: 'Data Structures & Algorithms',
    subject: 'Computer Science',
    cards: [
      { question: 'What is the time complexity of QuickSort in the average and worst case?', answer: 'Average: O(n log n)\nWorst Case: O(n²) when the pivot chosen is consistently the extreme element.' },
      { question: 'Explain the difference between a Process and a Thread.', answer: 'A Process is an execution unit with its own private memory space. A Thread is a lightweight sub-process sharing the heap and memory space of its parent process.' },
      { question: 'What is the advantage of an AVL Tree over a standard Binary Search Tree?', answer: 'An AVL Tree is self-balancing with a height factor strictly bounded by O(log n), ensuring searches never degrade to O(n).' },
      { question: 'What is Dynamic Programming and when is it applicable?', answer: 'An optimization technique solving complex problems by breaking them into overlapping subproblems with optimal substructure, caching results.' }
    ]
  },
  {
    id: 'webdev',
    title: 'Web Dev & JavaScript Engine',
    subject: 'Web Development',
    cards: [
      { question: 'What is the JavaScript Event Loop and Microtask Queue?', answer: 'The Event Loop coordinates code execution. Promises and MutationObservers go to the Microtask queue, executed before macrotasks (setTimeout).' },
      { question: 'Explain CSS Glassmorphism implementation.', answer: 'Achieved with backdrop-filter: blur(px), semi-transparent background (rgba), and a subtle border with box-shadow glow.' },
      { question: 'What is the difference between SQL and NoSQL databases?', answer: 'SQL (e.g. Postgres) uses fixed tabular schemas with ACID relations. NoSQL (e.g. MongoDB) uses flexible JSON/BSON document structures.' }
    ]
  }
];

export const FlashcardsApp = () => {
  const [decks, setDecks] = useState(() => {
    const saved = localStorage.getItem('studysync_flashcards');
    return saved ? JSON.parse(saved) : DEFAULT_DECKS;
  });

  const [activeDeckIdx, setActiveDeckIdx] = useState(0);
  const [cardIdx, setCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [masteryScores, setMasteryScores] = useState({});
  const [modalOpen, setModalOpen] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const { addToast } = useToast();

  const currentDeck = decks[activeDeckIdx] || decks[0];
  const currentCard = currentDeck.cards[cardIdx] || currentDeck.cards[0];

  const totalCards = currentDeck.cards.length;
  const cardKey = `${currentDeck.id}-${cardIdx}`;
  const currentMastery = masteryScores[cardKey] || 'unreviewed';

  const nextCard = () => {
    setIsFlipped(false);
    setCardIdx((prev) => (prev + 1) % totalCards);
  };

  const prevCard = () => {
    setIsFlipped(false);
    setCardIdx((prev) => (prev === 0 ? totalCards - 1 : prev - 1));
  };

  const shuffleCards = () => {
    setIsFlipped(false);
    const shuffled = [...currentDeck.cards].sort(() => Math.random() - 0.5);
    const updated = [...decks];
    updated[activeDeckIdx].cards = shuffled;
    setDecks(updated);
    setCardIdx(0);
    addToast('🔀 Deck shuffled!', 'info');
  };

  const markMastery = (status) => {
    setMasteryScores((prev) => ({ ...prev, [cardKey]: status }));
    if (status === 'mastered') {
      addToast('🎉 Card marked as Mastered!', 'success');
    } else {
      addToast('📝 Added to Needs Review list', 'info');
    }
    nextCard();
  };

  const handleAddCard = (e) => {
    e.preventDefault();
    if (!newQuestion.trim() || !newAnswer.trim()) {
      addToast('Please enter both question and answer', 'error');
      return;
    }

    const updated = [...decks];
    updated[activeDeckIdx].cards.push({
      question: newQuestion.trim(),
      answer: newAnswer.trim()
    });

    setDecks(updated);
    localStorage.setItem('studysync_flashcards', JSON.stringify(updated));
    setNewQuestion('');
    setNewAnswer('');
    setModalOpen(false);
    addToast('✨ New flashcard added to deck!', 'success');
  };

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto' }}>
      {/* Top Deck Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          {decks.map((d, idx) => (
            <button
              key={d.id}
              onClick={() => {
                setActiveDeckIdx(idx);
                setCardIdx(0);
                setIsFlipped(false);
              }}
              style={{
                padding: '8px 16px',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.88rem',
                fontWeight: 600,
                backgroundColor: activeDeckIdx === idx ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                color: activeDeckIdx === idx ? '#FFFFFF' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)'
              }}
            >
              {d.title}
            </button>
          ))}
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="btn-secondary"
          style={{ padding: '8px 16px', fontSize: '0.85rem' }}
        >
          <Plus size={16} />
          <span>Add Card</span>
        </button>
      </div>

      {/* Card Header Info */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
        <span>Card {cardIdx + 1} of {totalCards}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button onClick={shuffleCards} title="Shuffle Deck" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Shuffle size={16} /> Shuffle
          </button>
        </div>
      </div>

      {/* 3D Flip Card */}
      <div
        className={`flip-card-container ${isFlipped ? 'flipped' : ''}`}
        onClick={() => setIsFlipped(!isFlipped)}
      >
        <div className="flip-card-inner">
          {/* Front: Question */}
          <div className="flip-card-front glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-primary">QUESTION</span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Click to flip 🔄</span>
            </div>

            <div style={{ margin: 'auto 0', fontSize: '1.35rem', fontWeight: 600, lineHeight: 1.5 }}>
              {currentCard?.question}
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {currentDeck.subject}
            </div>
          </div>

          {/* Back: Answer */}
          <div className="flip-card-back glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-emerald">EXPLANATION / ANSWER</span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Click to flip back</span>
            </div>

            <div style={{ margin: 'auto 0', fontSize: '1.15rem', lineHeight: 1.6, color: 'var(--text-primary)', whiteSpace: 'pre-line' }}>
              {currentCard?.answer}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
              <button
                onClick={(e) => { e.stopPropagation(); markMastery('review'); }}
                style={{
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'rgba(245, 158, 11, 0.15)',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  color: 'var(--accent-amber)',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <AlertCircle size={15} /> Needs Review
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); markMastery('mastered'); }}
                style={{
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: 'var(--accent-emerald)',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <CheckCircle size={15} /> I Know It
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginTop: '24px' }}>
        <button onClick={prevCard} className="btn-secondary" style={{ padding: '10px 20px' }}>
          <ArrowLeft size={18} /> Prev
        </button>
        <button onClick={() => setIsFlipped(!isFlipped)} className="btn-secondary" style={{ padding: '10px 20px' }}>
          <RotateCw size={18} /> Flip Card
        </button>
        <button onClick={nextCard} className="btn-gradient" style={{ padding: '10px 24px' }}>
          Next <ArrowRight size={18} />
        </button>
      </div>

      {/* Add Custom Card Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create New Study Flashcard">
        <form onSubmit={handleAddCard} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
              Concept Question / Formula Prompt
            </label>
            <input
              type="text"
              placeholder="e.g. What is the time complexity of Heapify?"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
              Explanation / Solution
            </label>
            <textarea
              rows={4}
              placeholder="Write the precise explanation or answer..."
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                resize: 'vertical'
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary" style={{ padding: '10px 20px' }}>
              Cancel
            </button>
            <button type="submit" className="btn-gradient" style={{ padding: '10px 24px' }}>
              Add to Deck
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FlashcardsApp;
