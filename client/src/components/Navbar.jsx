import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import {
  BookOpen,
  Sparkles,
  LayoutDashboard,
  Search,
  Layers,
  Flame,
  Menu,
  X,
  LogOut,
  Upload,
  User as UserIcon
} from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  return (
    <header
      className="glass-navbar"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        width: '100%'
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '74px'
        }}
      >
        {/* Brand Logo */}
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '1.4rem',
            fontWeight: 800,
            letterSpacing: '-0.5px'
          }}
        >
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              background: 'var(--gradient-brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 15px rgba(99, 102, 241, 0.4)'
            }}
          >
            <BookOpen size={20} color="#FFFFFF" />
          </div>
          <span>
            Study<span className="text-gradient">Sync</span>
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          className="hide-mobile"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '28px',
            fontSize: '0.95rem',
            fontWeight: 500
          }}
        >
          <Link
            to="/"
            style={{
              color: isActive('/') ? 'var(--accent-primary)' : 'var(--text-secondary)',
              transition: 'color var(--transition-fast)'
            }}
          >
            Home
          </Link>
          <Link
            to="/notes"
            style={{
              color: isActive('/notes') ? 'var(--accent-primary)' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'color var(--transition-fast)'
            }}
          >
            <Search size={16} />
            Explore Notes
          </Link>
          <Link
            to="/study-hub"
            style={{
              color: isActive('/study-hub') ? 'var(--accent-primary)' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'color var(--transition-fast)'
            }}
          >
            <Sparkles size={16} style={{ color: 'var(--accent-cyan)' }} />
            Interactive Hub
          </Link>
          <Link
            to="/courses"
            style={{
              color: isActive('/courses') ? 'var(--accent-primary)' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'color var(--transition-fast)'
            }}
          >
            <Layers size={16} />
            Courses
          </Link>
        </nav>

        {/* Right Action Area */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <ThemeToggle />

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {/* Streak Badge */}
              <div
                className="badge badge-emerald hide-mobile"
                title="Your Study Streak"
              >
                <Flame size={15} style={{ color: 'var(--accent-amber)' }} />
                <span>{user.streakDays || 1}d Streak</span>
              </div>

              {/* Upload CTA */}
              <Link to="/upload" className="btn-gradient hide-mobile" style={{ padding: '8px 16px', fontSize: '0.88rem' }}>
                <Upload size={16} />
                <span>Share Note</span>
              </Link>

              {/* User Avatar & Profile */}
              <Link
                to="/dashboard"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--bg-tertiary)'
                }}
              >
                <img
                  src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                  alt={user.name}
                  style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <span className="hide-mobile" style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                  {user.name.split(' ')[0]}
                </span>
              </Link>

              <button
                onClick={logout}
                style={{ color: 'var(--text-muted)', display: 'flex', padding: '6px' }}
                title="Log Out"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Link
                to="/login"
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  padding: '8px 14px'
                }}
              >
                Log In
              </Link>
              <Link to="/register" className="btn-gradient" style={{ padding: '8px 18px', fontSize: '0.92rem' }}>
                Get Started
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{ display: 'none', color: 'var(--text-primary)' }}
            className="show-mobile-btn"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="glass-card"
          style={{
            padding: '20px',
            margin: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}
        >
          <Link to="/" onClick={() => setMobileMenuOpen(false)}>Home</Link>
          <Link to="/notes" onClick={() => setMobileMenuOpen(false)}>Explore Notes</Link>
          <Link to="/study-hub" onClick={() => setMobileMenuOpen(false)}>Interactive Hub</Link>
          <Link to="/courses" onClick={() => setMobileMenuOpen(false)}>Courses Catalog</Link>
          {user && (
            <>
              <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>Dashboard</Link>
              <Link to="/upload" onClick={() => setMobileMenuOpen(false)}>Share Study Note</Link>
              <button onClick={logout} style={{ textAlign: 'left', color: 'var(--accent-rose)' }}>Log Out</button>
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
