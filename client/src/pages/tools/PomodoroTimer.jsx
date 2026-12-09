import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Sparkles, CheckCircle2 } from 'lucide-react';
import { soundEngine } from '../../components/AudioSynthesizer';
import confetti from 'canvas-confetti';
import { useToast } from '../../context/ToastContext';

const MODES = {
  pomodoro: { label: 'Focus Session', time: 25 * 60 },
  shortBreak: { label: 'Short Break', time: 5 * 60 },
  longBreak: { label: 'Long Break', time: 15 * 60 }
};

export const PomodoroTimer = () => {
  const [mode, setMode] = useState('pomodoro');
  const [timeLeft, setTimeLeft] = useState(MODES.pomodoro.time);
  const [isActive, setIsActive] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const [ambientSound, setAmbientSound] = useState('none');
  const { addToast } = useToast();

  const totalTime = MODES[mode].time;
  const progressPercent = ((totalTime - timeLeft) / totalTime) * 100;

  // SVG circular properties
  const radius = 110;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (isActive && timeLeft === 0) {
      // Completed!
      soundEngine.playChime();
      soundEngine.stopAmbient();
      setAmbientSound('none');
      setIsActive(false);

      if (mode === 'pomodoro') {
        setCompletedSessions((prev) => prev + 1);
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        addToast('🎉 Great focus session completed! Take a well-deserved break.', 'success');
      } else {
        addToast('⚡ Break is over! Ready to dive back in?', 'info');
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, mode, addToast]);

  const switchMode = (newMode) => {
    setIsActive(false);
    setMode(newMode);
    setTimeLeft(MODES[newMode].time);
  };

  const toggleTimer = () => {
    if (!isActive) {
      soundEngine.init();
      if (ambientSound !== 'none') {
        soundEngine.startAmbient(ambientSound);
      }
    }
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(MODES[mode].time);
    soundEngine.stopAmbient();
    setAmbientSound('none');
  };

  const handleAmbientChange = (sound) => {
    setAmbientSound(sound);
    if (sound === 'none') {
      soundEngine.stopAmbient();
    } else {
      soundEngine.startAmbient(sound);
    }
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className="glass-card"
      style={{
        padding: '36px',
        borderRadius: 'var(--radius-xl)',
        maxWidth: '540px',
        margin: '0 auto',
        textAlign: 'center'
      }}
    >
      {/* Mode Selectors */}
      <div
        style={{
          display: 'inline-flex',
          backgroundColor: 'var(--bg-tertiary)',
          padding: '6px',
          borderRadius: 'var(--radius-full)',
          gap: '6px',
          marginBottom: '32px'
        }}
      >
        {Object.entries(MODES).map(([key, val]) => (
          <button
            key={key}
            onClick={() => switchMode(key)}
            style={{
              padding: '8px 18px',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.88rem',
              fontWeight: 600,
              backgroundColor: mode === key ? 'var(--accent-primary)' : 'transparent',
              color: mode === key ? '#FFFFFF' : 'var(--text-secondary)',
              transition: 'all var(--transition-fast)'
            }}
          >
            {val.label}
          </button>
        ))}
      </div>

      {/* Circular Timer Visual */}
      <div style={{ position: 'relative', width: '280px', height: '280px', margin: '0 auto 32px' }}>
        <svg width="280" height="280" style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx="140"
            cy="140"
            r={radius}
            stroke="var(--bg-tertiary)"
            strokeWidth="12"
            fill="transparent"
          />
          <circle
            cx="140"
            cy="140"
            r={radius}
            stroke="url(#timerGrad)"
            strokeWidth="12"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
          <defs>
            <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#6366F1" />
              <stop offset="100%" stop-color="#06B6D4" />
            </linearGradient>
          </defs>
        </svg>

        {/* Center Time Display */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <span style={{ fontSize: '3.6rem', fontWeight: 800, fontFamily: 'var(--font-mono)', letterSpacing: '-1px' }}>
            {formatTime(timeLeft)}
          </span>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
            {MODES[mode].label}
          </span>
        </div>
      </div>

      {/* Timer Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginBottom: '32px' }}>
        <button
          onClick={toggleTimer}
          className="btn-gradient"
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            padding: 0,
            boxShadow: '0 8px 25px rgba(99, 102, 241, 0.4)'
          }}
          title={isActive ? 'Pause' : 'Start'}
        >
          {isActive ? <Pause size={28} /> : <Play size={28} style={{ marginLeft: '4px' }} />}
        </button>

        <button
          onClick={resetTimer}
          className="btn-secondary"
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '50%',
            padding: 0
          }}
          title="Reset Timer"
        >
          <RotateCcw size={20} />
        </button>
      </div>

      {/* Ambient Soundscapes Selector */}
      <div
        style={{
          borderTop: '1px solid var(--border-color)',
          paddingTop: '24px',
          textAlign: 'left'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: 600 }}>
            {ambientSound === 'none' ? <VolumeX size={16} /> : <Volume2 size={16} style={{ color: 'var(--accent-primary)' }} />}
            <span>Focus Soundscapes (Web Audio)</span>
          </div>
          <span className="badge badge-emerald">
            <CheckCircle2 size={12} />
            <span>{completedSessions} Finished Today</span>
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'none', label: 'Off' },
            { id: 'rain', label: '🌧 Soft Rain' },
            { id: 'lofi', label: '🎧 Lofi Beat' },
            { id: 'cafe', label: '☕ Cafe Vibe' },
            { id: 'whitenoise', label: '🌊 White Noise' }
          ].map((snd) => (
            <button
              key={snd.id}
              onClick={() => handleAmbientChange(snd.id)}
              style={{
                padding: '6px 14px',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.82rem',
                fontWeight: 600,
                backgroundColor: ambientSound === snd.id ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                color: ambientSound === snd.id ? '#FFFFFF' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
                transition: 'all var(--transition-fast)'
              }}
            >
              {snd.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PomodoroTimer;
