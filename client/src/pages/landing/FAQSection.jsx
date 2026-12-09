import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    q: 'How does AI Semantic Search work on StudySync?',
    a: 'Unlike traditional keyword matchers that miss relevant notes if exact words differ, StudySync uses dense vector embeddings (MiniLM transformer models). When you search for "Graph shortest path", it automatically matches Dijkstra notes, BFS shortest reach summaries, and Bellman-Ford comparisons.'
  },
  {
    q: 'Can I upload my own handwritten notes and PDFs?',
    a: 'Yes! You can upload PDFs, Word documents, Markdown files, or images. Our backend extracts textual content using pdf-parse, indexes it for AI search, and stores your documents safely on cloud storage.'
  },
  {
    q: 'Do the focus sounds require an internet stream or external files?',
    a: 'No! StudySync uses the Web Audio API to synthesize ambient soundscapes (rain, lofi hum, cafe acoustics, white noise) directly inside your web browser with zero external network audio streaming required.'
  },
  {
    q: 'How does the Spaced Repetition Flashcard system work?',
    a: 'When you review cards, you can mark them as "I Know It" (Mastered) or "Needs Review". The system tracks your retention rate and prioritizes cards that need reinforcement before your exams.'
  }
];

export const FAQSection = () => {
  const [openIdx, setOpenIdx] = useState(null);

  const toggle = (idx) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <section style={{ padding: '60px 0 80px' }} id="faq">
      <div className="container" style={{ maxWidth: '800px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <span className="badge badge-primary" style={{ marginBottom: '14px' }}>
            Got Questions?
          </span>
          <h2 style={{ fontSize: '2.2rem', fontWeight: 800 }}>
            Frequently Asked <span className="text-gradient">Questions</span>
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={idx}
                className="glass-card"
                style={{
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                  cursor: 'pointer'
                }}
                onClick={() => toggle(idx)}
              >
                <div
                  style={{
                    padding: '22px 28px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px'
                  }}
                >
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{faq.q}</h4>
                  <ChevronDown
                    size={20}
                    style={{
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0)',
                      transition: 'transform var(--transition-normal)',
                      color: 'var(--accent-primary)',
                      flexShrink: 0
                    }}
                  />
                </div>
                {isOpen && (
                  <div
                    style={{
                      padding: '0 28px 22px',
                      color: 'var(--text-secondary)',
                      fontSize: '0.95rem',
                      lineHeight: 1.6,
                      borderTop: '1px solid var(--border-color)'
                    }}
                  >
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
