import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { Moon, Sun } from 'lucide-react';

export const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'aurora';

  const toggle = () => {
    setTheme(isDark ? 'light' : 'aurora');
  };

  return (
    <button
      onClick={toggle}
      className="glass-card theme-toggle-btn"
      style={{
        height: '38px',
        padding: '0 14px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        borderRadius: 'var(--radius-full)',
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        color: 'var(--text-primary)',
        cursor: 'pointer',
        transition: 'all var(--transition-fast)'
      }}
      title={isDark ? 'Switch to Clean Light mode' : 'Switch to Aurora Dark mode'}
      aria-label="Toggle Dark/Light Mode"
    >
      {isDark ? (
        <>
          <Moon size={16} style={{ color: 'var(--accent-cyan)', filter: 'drop-shadow(0 0 4px var(--accent-cyan))' }} />
          <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Dark</span>
        </>
      ) : (
        <>
          <Sun size={16} style={{ color: 'var(--accent-amber)', filter: 'drop-shadow(0 0 4px var(--accent-amber))' }} />
          <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Light</span>
        </>
      )}
    </button>
  );
};

export default ThemeToggle;
