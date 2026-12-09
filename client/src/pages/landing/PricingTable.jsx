import React from 'react';
import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';

const features = [
  'Upload PDFs, Word documents, Markdown and images for semantic indexing',
  'AI semantic search that ranks notes by meaning, not just keywords',
  'Spaced repetition flashcards with mastery tracking',
  'Pomodoro focus timer with browser-synthesised ambient soundscapes',
  'SyncAI tutor for concept breakdowns, quizzes and summaries',
  'Course vaults, comments, upvotes and bookmarks'
];

export const PricingTable = () => {
  return (
    <section style={{ padding: '80px 0' }} id="pricing">
      <div className="container">
        <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 40px' }}>
          <span className="badge badge-primary" style={{ marginBottom: '14px' }}>
            Access
          </span>
          <h2 style={{ fontSize: '2.4rem', fontWeight: 800, marginBottom: '16px' }}>
            Free to <span className="text-gradient">use</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem' }}>
            StudySync is a student project. Every feature is available to every account, with no paid tiers and no billing.
          </p>
        </div>

        <div style={{ maxWidth: '620px', margin: '0 auto' }}>
          <div
            className="glass-card"
            style={{
              padding: '36px',
              borderRadius: 'var(--radius-xl)',
              border: '1px solid var(--border-color)'
            }}
          >
            <h3 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '8px' }}>Everything included</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '28px' }}>
              Create an account and the whole workspace is open to you.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '32px' }}>
              {features.map((f, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '0.92rem' }}>
                  <div
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(16, 185, 129, 0.15)',
                      color: 'var(--accent-emerald)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px'
                    }}
                  >
                    <Check size={12} strokeWidth={3} />
                  </div>
                  <span style={{ color: 'var(--text-secondary)' }}>{f}</span>
                </div>
              ))}
            </div>

            <Link
              to="/register"
              className="btn-gradient"
              style={{ width: '100%', textAlign: 'center', boxSizing: 'border-box' }}
            >
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PricingTable;
