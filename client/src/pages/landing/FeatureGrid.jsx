import React from 'react';
import {
  Calendar,
  Layers,
  Sparkles,
  Users,
  BarChart3,
  Headphones,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

const features = [
  {
    icon: Calendar,
    title: 'Customizable Study Plans',
    desc: 'Structure your exam prep with adaptive milestones, Kanban boards, and deadline countdowns tailored to your course syllabus.',
    badge: 'Focus Planner'
  },
  {
    icon: Layers,
    title: 'Vast Resource Repository',
    desc: 'Access verified peer lecture notes, past exam papers, and code cheat-sheets with instant PDF text extraction & search.',
    badge: 'Sync Vault'
  },
  {
    icon: Sparkles,
    title: 'Spaced Repetition Flashcards',
    desc: 'Master complex formulas and algorithms with 3D interactive flashcards that adapt review intervals based on your recall score.',
    badge: 'Memory Engine'
  },
  {
    icon: Users,
    title: 'Collaborative Study Rooms',
    desc: 'Sync timer sessions with classmates, upvote high-yield notes, and engage in constructive academic discussions.',
    badge: 'Peer Network'
  },
  {
    icon: BarChart3,
    title: 'Analytics & Streak Tracking',
    desc: 'Visualize daily focus hours, weekly productivity heatmaps, and maintain unbroken study streaks for maximum retention.',
    badge: 'Performance'
  },
  {
    icon: Headphones,
    title: 'Focus Audio Soundscapes',
    desc: 'Immerse yourself with built-in ambient noise generators—synthesizing soft rain, lofi hums, coffee shop vibes, and white noise.',
    badge: 'Web Audio'
  }
];

export const FeatureGrid = () => {
  return (
    <section style={{ padding: '80px 0' }} id="features">
      <div className="container">
        {/* Section Header */}
        <div style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto 60px' }}>
          <span className="badge badge-primary" style={{ marginBottom: '14px' }}>
            Core Capabilities
          </span>
          <h2 style={{ fontSize: '2.4rem', fontWeight: 800, letterSpacing: '-0.5px', marginBottom: '16px' }}>
            Engineered for <span className="text-gradient">Peak Academic Focus</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', lineHeight: 1.6 }}>
            Everything you need to organize coursework, internalize complex concepts, and collaborate with peers across semesters.
          </p>
        </div>

        {/* Feature Cards Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '30px'
          }}
        >
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                className="glass-card"
                style={{
                  padding: '32px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  borderRadius: 'var(--radius-xl)'
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '20px'
                    }}
                  >
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '14px',
                        background: 'rgba(99, 102, 241, 0.15)',
                        border: '1px solid rgba(99, 102, 241, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Icon size={24} style={{ color: 'var(--accent-primary)' }} />
                    </div>
                    <span className="badge">{feat.badge}</span>
                  </div>

                  <h3 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '12px' }}>
                    {feat.title}
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '24px' }}>
                    {feat.desc}
                  </p>
                </div>

                <Link
                  to="/study-hub"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: 'var(--accent-primary)',
                    fontWeight: 600,
                    fontSize: '0.9rem'
                  }}
                >
                  <span>Experience feature</span>
                  <ArrowRight size={16} />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeatureGrid;
