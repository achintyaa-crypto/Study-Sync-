import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, BookOpen, CheckCircle2 } from 'lucide-react';

export const HeroSection = () => {
  return (
    <section
      style={{
        position: 'relative',
        padding: '80px 0 60px',
        overflow: 'hidden'
      }}
    >
      {/* Background Radial Glow */}
      <div
        style={{
          position: 'absolute',
          top: '-15%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '800px',
          height: '400px',
          background: 'var(--gradient-hero)',
          borderRadius: '50%',
          filter: 'blur(70px)',
          zIndex: 0,
          pointerEvents: 'none'
        }}
      />

      <div className="container" style={{ position: 'relative', zIndex: 1 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '50px',
            alignItems: 'center'
          }}
        >
          {/* Left Column: Hero Copy */}
          <div>
            <div
              className="badge badge-primary"
              style={{ marginBottom: '20px', padding: '6px 16px' }}
            >
              <Sparkles size={15} style={{ color: 'var(--accent-cyan)' }} />
              <span>Student-built academic collaboration platform</span>
            </div>

            <h1
              style={{
                fontSize: 'clamp(2.4rem, 5vw, 3.8rem)',
                fontWeight: 800,
                lineHeight: 1.15,
                letterSpacing: '-1px',
                marginBottom: '24px'
              }}
            >
              Seamless Learning for{' '}
              <span className="text-gradient">Brighter Futures</span>
            </h1>

            <p
              style={{
                fontSize: '1.15rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.65,
                marginBottom: '36px',
                maxWidth: '540px'
              }}
            >
              A study workspace that combines AI semantic search over your course notes, spaced repetition flashcards, synchronized Pomodoro focus rooms, and concept breakdowns from an in-app tutor.
            </p>

            {/* Action CTAs */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                flexWrap: 'wrap',
                marginBottom: '40px'
              }}
            >
              <Link to="/study-hub" className="btn-gradient" style={{ padding: '14px 28px', fontSize: '1rem' }}>
                <span>Open Study Hub</span>
                <ArrowRight size={18} />
              </Link>
              <Link to="/notes" className="btn-secondary" style={{ padding: '14px 24px', fontSize: '1rem' }}>
                <BookOpen size={18} />
                <span>Browse Notes</span>
              </Link>
            </div>

            {/* What it is built with */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '28px',
                flexWrap: 'wrap',
                borderTop: '1px solid var(--border-color)',
                paddingTop: '24px',
                fontSize: '0.9rem',
                color: 'var(--text-secondary)'
              }}
            >
              <span>React 19 + Vite</span>
              <span>Express REST API</span>
              <span>MongoDB Atlas</span>
              <span>Hugging Face embeddings</span>
            </div>
          </div>

          {/* Right Column: Example study session */}
          <div>
            <div
              className="glass-card"
              style={{
                padding: '30px',
                borderRadius: 'var(--radius-xl)',
                position: 'relative'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '20px'
                }}
              >
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Example study session
                </span>
                <span className="badge badge-primary">Sample data</span>
              </div>

              {/* Example note card */}
              <div
                style={{
                  backgroundColor: 'var(--bg-tertiary)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '20px',
                  marginBottom: '20px',
                  border: '1px solid var(--border-color)'
                }}
              >
                <div style={{ marginBottom: '12px' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                    CS201 · Data Structures
                  </span>
                  <h3 style={{ fontSize: '1.15rem', marginTop: '4px' }}>
                    Dynamic Programming &amp; Trees
                  </h3>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                  <span>Flashcard mastery</span>
                  <span>18 of 24 cards</span>
                </div>

                <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: '75%',
                      height: '100%',
                      background: 'var(--gradient-brand)'
                    }}
                  />
                </div>
              </div>

              {/* Mini Features List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
                  <CheckCircle2 size={18} style={{ color: 'var(--accent-emerald)', flexShrink: 0 }} />
                  <span>PDF text extraction and semantic indexing</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
                  <CheckCircle2 size={18} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />
                  <span>Spaced repetition flashcards with mastery states</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
                  <CheckCircle2 size={18} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                  <span>Ambient soundscapes synthesised in the browser</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
