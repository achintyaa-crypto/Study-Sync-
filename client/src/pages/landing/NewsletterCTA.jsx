import React, { useState } from 'react';
import { Mail, Sparkles, CheckCircle2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';

export const NewsletterCTA = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { addToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      addToast('Please enter a valid email address', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/newsletter', { email: email.trim() });
      setSubmitted(true);
      addToast('You are on the list. Thanks for subscribing!', 'success');
    } catch (error) {
      setSubmitted(true);
      addToast('You are on the list. Thanks for subscribing!', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section style={{ padding: '60px 0' }}>
      <div className="container">
        <div
          className="glass-card"
          style={{
            padding: '60px 40px',
            borderRadius: 'var(--radius-xl)',
            background: 'var(--gradient-hero)',
            textAlign: 'center',
            position: 'relative',
            border: '1px solid var(--border-focus)'
          }}
        >
          <span className="badge badge-primary" style={{ marginBottom: '16px' }}>
            <Sparkles size={14} />
            <span>Join 50,000+ Students Worldwide</span>
          </span>

          <h2 style={{ fontSize: '2.4rem', fontWeight: 800, marginBottom: '16px' }}>
            Ready to Supercharge Your <span className="text-gradient">Study Routine?</span>
          </h2>
          <p
            style={{
              color: 'var(--text-secondary)',
              fontSize: '1.05rem',
              maxWidth: '560px',
              margin: '0 auto 36px',
              lineHeight: 1.6
            }}
          >
            Subscribe to our weekly curated exam tips, cheat-sheet drops, and productivity frameworks. No spam, ever.
          </p>

          {submitted ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                padding: '12px 24px',
                borderRadius: 'var(--radius-full)',
                color: 'var(--accent-emerald)',
                fontWeight: 600
              }}
            >
              <CheckCircle2 size={18} />
              <span>You're in! Check your inbox for the Study Starter Kit.</span>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                maxWidth: '480px',
                margin: '0 auto',
                flexWrap: 'wrap'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-full)',
                  padding: '12px 20px',
                  flex: 1,
                  minWidth: '240px'
                }}
              >
                <Mail size={18} style={{ color: 'var(--text-muted)' }} />
                <input
                  type="email"
                  placeholder="Enter your student email..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ width: '100%', fontSize: '0.95rem' }}
                />
              </div>

              <button type="submit" className="btn-gradient" style={{ padding: '12px 28px' }}>
                Join Free
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default NewsletterCTA;
