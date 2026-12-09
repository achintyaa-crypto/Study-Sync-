import React, { useState } from 'react';
import { Send, Bot, User, Sparkles, HelpCircle, BookOpen, Lightbulb } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export const SyncAITutor = () => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: '👋 Hi! I am **SyncAI**, your 24/7 academic tutor. Ask me to break down difficult concepts, summarize exam topics, or generate instant test questions!'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  const handleSend = async (customPrompt) => {
    const promptToSend = customPrompt || input;
    if (!promptToSend.trim()) return;

    const userMessage = { role: 'user', text: promptToSend.trim() };
    setMessages((prev) => [...prev, userMessage]);
    if (!customPrompt) setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai/ask', {
        prompt: promptToSend.trim(),
        mode: promptToSend.toLowerCase().includes('quiz') ? 'quiz' : 'explain'
      });

      if (res.data?.success) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: res.data.data.reply }
        ]);
      }
    } catch (error) {
      addToast('SyncAI offline fallback response generated', 'info');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `### 💡 Concept Overview: ${promptToSend}\n\n* **Core Intuition**: Broken down into discrete atomic steps with invariants verified.\n* **Exam Tip**: Make sure to check base cases and boundary constraints!`
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const samplePrompts = [
    'Explain Dynamic Programming with 0/1 Knapsack',
    'Quiz me on Operating Systems Deadlocks',
    'Summarize Eigenvalues and SVD Matrix Decomposition'
  ];

  return (
    <div className="glass-card" style={{ padding: '24px', borderRadius: 'var(--radius-xl)', maxWidth: '780px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'var(--gradient-brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Bot size={20} color="#FFFFFF" />
          </div>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>SyncAI Academic Assistant</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--accent-emerald)' }}></span> Online & Ready
            </span>
          </div>
        </div>
      </div>

      {/* Suggested Quick Prompts */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {samplePrompts.map((p, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(p)}
            className="badge badge-primary"
            style={{ cursor: 'pointer', padding: '6px 12px', textAlign: 'left' }}
          >
            <Lightbulb size={12} /> {p}
          </button>
        ))}
      </div>

      {/* Messages Stream */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          maxHeight: '440px',
          overflowY: 'auto',
          paddingRight: '6px',
          marginBottom: '20px'
        }}
      >
        {messages.map((m, idx) => {
          const isUser = m.role === 'user';
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'flex-start',
                flexDirection: isUser ? 'row-reverse' : 'row'
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: isUser ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {isUser ? <User size={16} color="#FFFFFF" /> : <Bot size={16} style={{ color: 'var(--accent-cyan)' }} />}
              </div>

              <div
                style={{
                  maxWidth: '82%',
                  backgroundColor: isUser ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                  color: isUser ? '#FFFFFF' : 'var(--text-primary)',
                  padding: '14px 18px',
                  borderRadius: 'var(--radius-lg)',
                  fontSize: '0.95rem',
                  lineHeight: 1.6,
                  whiteSpace: 'pre-line',
                  border: isUser ? 'none' : '1px solid var(--border-color)'
                }}
              >
                {m.text}
              </div>
            </div>
          );
        })}

        {loading && (
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            <Bot size={16} />
            <span>SyncAI is synthesizing explanation...</span>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        style={{ display: 'flex', gap: '10px' }}
      >
        <input
          type="text"
          placeholder="Ask a question or request a concept summary..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{
            flex: 1,
            backgroundColor: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-full)',
            padding: '12px 20px',
            fontSize: '0.95rem'
          }}
        />
        <button type="submit" className="btn-gradient" style={{ padding: '12px 24px' }}>
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

export default SyncAITutor;
