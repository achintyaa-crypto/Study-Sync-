import React, { useState } from 'react';
import PomodoroTimer from './PomodoroTimer';
import FlashcardsApp from './FlashcardsApp';
import MarkdownPad from './MarkdownPad';
import KanbanBoard from './KanbanBoard';
import SyncAITutor from './SyncAITutor';
import { Clock, Layers, FileText, CheckSquare, Bot, Sparkles } from 'lucide-react';

const TOOLS = [
  { id: 'pomodoro', name: 'Pomodoro Timer', icon: Clock, desc: 'Focus sessions & Web Audio soundscapes' },
  { id: 'flashcards', name: '3D Flashcards', icon: Layers, desc: 'Spaced repetition concept mastery' },
  { id: 'notepad', name: 'Sync Notes Pad', icon: FileText, desc: 'Markdown editor & auto-export' },
  { id: 'kanban', name: 'Study Kanban', icon: CheckSquare, desc: 'Syllabus milestone tracker' },
  { id: 'ai-tutor', name: 'SyncAI Tutor', icon: Bot, desc: 'Instant 24/7 concept breakdown' }
];

export const StudyHub = () => {
  const [activeTool, setActiveTool] = useState('pomodoro');

  return (
    <div className="container" style={{ padding: '40px 24px 80px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', maxWidth: '650px', margin: '0 auto 36px' }}>
        <span className="badge badge-primary" style={{ marginBottom: '12px' }}>
          <Sparkles size={14} />
          <span>All-In-One Study Suite</span>
        </span>
        <h1 style={{ fontSize: '2.6rem', fontWeight: 800, letterSpacing: '-0.5px', marginBottom: '12px' }}>
          Interactive <span className="text-gradient">Study Hub</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem' }}>
          Everything you need for deep focus, spaced retention, and academic productivity in one synchronized workspace.
        </p>
      </div>

      {/* Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '10px',
          flexWrap: 'wrap',
          marginBottom: '40px'
        }}
      >
        {TOOLS.map((t) => {
          const Icon = t.icon;
          const isSelected = activeTool === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTool(t.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 20px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: isSelected ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
                border: isSelected ? '1px solid var(--border-focus)' : '1px solid var(--border-color)',
                fontWeight: 600,
                fontSize: '0.92rem',
                boxShadow: isSelected ? '0 4px 20px rgba(99, 102, 241, 0.35)' : 'none',
                transition: 'all var(--transition-fast)'
              }}
            >
              <Icon size={18} />
              <span>{t.name}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tool View */}
      <div>
        {activeTool === 'pomodoro' && <PomodoroTimer />}
        {activeTool === 'flashcards' && <FlashcardsApp />}
        {activeTool === 'notepad' && <MarkdownPad />}
        {activeTool === 'kanban' && <KanbanBoard />}
        {activeTool === 'ai-tutor' && <SyncAITutor />}
      </div>
    </div>
  );
};

export default StudyHub;
