import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Github, Twitter, Linkedin, Heart, ArrowUp } from 'lucide-react';

export const Footer = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      style={{
        backgroundColor: 'var(--bg-secondary)',
        borderTop: '1px solid var(--border-color)',
        padding: '60px 0 30px',
        marginTop: '80px'
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '40px',
            marginBottom: '50px'
          }}
        >
          {/* Column 1: Brand & Mission */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <div
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  background: 'var(--gradient-brand)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <BookOpen size={18} color="#FFFFFF" />
              </div>
              <span style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                Study<span className="text-gradient">Sync</span>
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '20px' }}>
              Seamless Learning for Brighter Futures. Empowering students worldwide with AI semantic resource sync, spaced repetition, and focus tools.
            </p>
            <div style={{ display: 'flex', gap: '14px', color: 'var(--text-muted)' }}>
              <a href="https://github.com" target="_blank" rel="noreferrer" style={{ color: 'inherit' }}><Github size={18} /></a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" style={{ color: 'inherit' }}><Twitter size={18} /></a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" style={{ color: 'inherit' }}><Linkedin size={18} /></a>
            </div>
          </div>

          {/* Column 2: Platform Tools */}
          <div>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '18px' }}>Interactive Tools</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <Link to="/study-hub">⏱ Pomodoro Focus Timer</Link>
              <Link to="/study-hub">🗂 Spaced Repetition Decks</Link>
              <Link to="/study-hub">📝 Live Sync Markdown Pad</Link>
              <Link to="/study-hub">✅ Kanban Milestone Board</Link>
              <Link to="/study-hub">🤖 SyncAI Study Assistant</Link>
            </div>
          </div>

          {/* Column 3: Resources */}
          <div>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '18px' }}>Study Resources</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <Link to="/notes">All Lecture Notes</Link>
              <Link to="/courses">Course Catalogs</Link>
              <Link to="/notes?department=Computer%20Science">Computer Science</Link>
              <Link to="/notes?department=Mathematics">Mathematics</Link>
              <Link to="/upload">Upload Study Resource</Link>
            </div>
          </div>

          {/* Column 4: System Status */}
          <div>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '18px' }}>System Status</h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--accent-emerald)', display: 'inline-block' }}></span>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>All Systems Operational</span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Powered by MongoDB Atlas, Cloudinary Storage & Hugging Face AI Models.
            </p>
          </div>
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            borderTop: '1px solid var(--border-color)',
            paddingTop: '25px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            fontSize: '0.85rem',
            color: 'var(--text-muted)'
          }}
        >
          <div>
            © {new Date().getFullYear()} StudySync Platform. Built with <Heart size={14} style={{ color: 'var(--accent-rose)', verticalAlign: 'middle' }} /> for students.
          </div>
          <button
            onClick={scrollToTop}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              color: 'var(--text-secondary)',
              fontWeight: 600
            }}
          >
            Back to Top <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
