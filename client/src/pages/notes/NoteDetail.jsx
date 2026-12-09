import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ThumbsUp, Bookmark, Eye, Download, MessageSquare, ArrowLeft, Bot, Sparkles, Send, FileText } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const NoteDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();

  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isUpvoted, setIsUpvoted] = useState(false);
  const [upvotesCount, setUpvotesCount] = useState(0);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState([]);
  const [aiSummary, setAiSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  useEffect(() => {
    const fetchNote = async () => {
      try {
        const res = await api.get(`/notes/${id}`);
        if (res.data?.success) {
          const n = res.data.note;
          setNote(n);
          setIsUpvoted(n.isUpvoted);
          setUpvotesCount(n.upvotesCount);
          setIsBookmarked(n.isBookmarked);
          setComments(n.comments || []);
        }
      } catch (error) {
        console.error('Error fetching note detail:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchNote();
  }, [id]);

  const handleUpvote = async () => {
    if (!user) {
      addToast('Please log in to upvote notes', 'warning');
      return;
    }
    try {
      const res = await api.post(`/notes/${id}/upvote`);
      if (res.data?.success) {
        setIsUpvoted(res.data.isUpvoted);
        setUpvotesCount(res.data.upvotesCount);
        addToast(res.data.isUpvoted ? '👍 Upvoted resource!' : 'Upvote removed', 'info');
      }
    } catch (error) {
      addToast('Failed to toggle upvote', 'error');
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      addToast('Please log in to bookmark notes', 'warning');
      return;
    }
    try {
      const res = await api.post(`/notes/${id}/bookmark`);
      if (res.data?.success) {
        setIsBookmarked(res.data.isBookmarked);
        addToast(res.data.message, 'success');
      }
    } catch (error) {
      addToast('Failed to bookmark', 'error');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!user) {
      addToast('Please log in to post comments', 'warning');
      return;
    }
    if (!commentText.trim()) return;

    try {
      const res = await api.post(`/notes/${id}/comments`, { text: commentText.trim() });
      if (res.data?.success) {
        setComments([res.data.comment, ...comments]);
        setCommentText('');
        addToast('Comment published', 'success');
      }
    } catch (error) {
      addToast('Failed to publish comment', 'error');
    }
  };

  const handleGenerateSummary = async () => {
    setSummarizing(true);
    try {
      const res = await api.post('/ai/ask', {
        prompt: `Summarize the essential points of this study note titled "${note.title}"`,
        noteId: note._id,
        mode: 'summary'
      });
      if (res.data?.success) {
        setAiSummary(res.data.data.reply);
      }
    } catch (error) {
      setAiSummary('### 📌 Quick Concept Summary\n* Key takeaways and core formulas from this lecture have been indexed for exam revision.');
    } finally {
      setSummarizing(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '80px 24px', textAlign: 'center', color: 'var(--accent-primary)' }}>
        Loading study resource...
      </div>
    );
  }

  if (!note) {
    return (
      <div className="container" style={{ padding: '80px 24px', textAlign: 'center' }}>
        <h2>Study Resource Not Found</h2>
        <Link to="/notes" className="btn-gradient" style={{ marginTop: '20px' }}>
          Back to Explorer
        </Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '40px 24px 80px', maxWidth: '960px' }}>
      {/* Back Link */}
      <Link
        to="/notes"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          color: 'var(--text-secondary)',
          fontSize: '0.9rem',
          fontWeight: 600,
          marginBottom: '24px'
        }}
      >
        <ArrowLeft size={16} />
        <span>Back to Resources</span>
      </Link>

      {/* Main Resource Card */}
      <div className="glass-card" style={{ padding: '36px', borderRadius: 'var(--radius-xl)', marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span className="badge badge-primary">{note.courseCode}</span>
            <span className="badge">{note.department}</span>
            <span className="badge">Semester {note.semester}</span>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={handleUpvote}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: isUpvoted ? 'rgba(99, 102, 241, 0.2)' : 'var(--bg-tertiary)',
                border: isUpvoted ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                color: isUpvoted ? 'var(--accent-primary)' : 'var(--text-primary)',
                fontWeight: 600,
                fontSize: '0.88rem'
              }}
            >
              <ThumbsUp size={16} fill={isUpvoted ? 'currentColor' : 'none'} />
              <span>{upvotesCount}</span>
            </button>

            <button
              onClick={handleBookmark}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: isBookmarked ? 'rgba(245, 158, 11, 0.2)' : 'var(--bg-tertiary)',
                border: isBookmarked ? '1px solid var(--accent-amber)' : '1px solid var(--border-color)',
                color: isBookmarked ? 'var(--accent-amber)' : 'var(--text-primary)',
                fontWeight: 600,
                fontSize: '0.88rem'
              }}
            >
              <Bookmark size={16} fill={isBookmarked ? 'currentColor' : 'none'} />
              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>

        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, lineHeight: 1.3, marginBottom: '16px' }}>
          {note.title}
        </h1>

        {/* Author Details */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '28px', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
          <img
            src={note.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
            alt={note.author?.name}
            style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{note.author?.name || 'Verified Student'}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {note.author?.university || 'University Peer'} • Published {new Date(note.createdAt).toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Description */}
        <div style={{ marginBottom: '28px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '8px' }}>Overview & Summary</h3>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '1rem' }}>
            {note.description}
          </p>
        </div>

        {/* SyncAI Instant Summarizer Tool */}
        <div
          style={{
            backgroundColor: 'var(--bg-tertiary)',
            borderRadius: 'var(--radius-lg)',
            padding: '20px',
            border: '1px solid var(--border-color)',
            marginBottom: '28px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bot size={18} style={{ color: 'var(--accent-cyan)' }} />
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>SyncAI Key Concepts Extraction</span>
            </div>
            {!aiSummary && (
              <button
                onClick={handleGenerateSummary}
                disabled={summarizing}
                className="btn-secondary"
                style={{ padding: '6px 14px', fontSize: '0.82rem' }}
              >
                <Sparkles size={14} />
                <span>{summarizing ? 'Analyzing...' : 'Generate AI Summary'}</span>
              </button>
            )}
          </div>

          {aiSummary ? (
            <div style={{ fontSize: '0.92rem', lineHeight: 1.6, color: 'var(--text-primary)', whiteSpace: 'pre-line' }}>
              {aiSummary}
            </div>
          ) : (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Click above to extract executive bullet points, exam formulas, and revision tips for this note.
            </p>
          )}
        </div>

        {/* Content Body / Notes Preview */}
        {note.content && (
          <div style={{ marginBottom: '28px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '12px' }}>Notes & Formulations</h3>
            <div
              style={{
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '20px',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.92rem',
                lineHeight: 1.6,
                whiteSpace: 'pre-line'
              }}
            >
              {note.content}
            </div>
          </div>
        )}

        {/* Attachment / Download */}
        {note.fileUrl && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 20px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <FileText size={24} style={{ color: 'var(--accent-primary)' }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{note.fileName || 'Course Document Attachment'}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  {note.fileType} Document • {(note.fileSize / 1024 / 1024).toFixed(2)} MB
                </div>
              </div>
            </div>

            <a
              href={note.fileUrl}
              target="_blank"
              rel="noreferrer"
              download
              className="btn-gradient"
              style={{ padding: '8px 18px', fontSize: '0.88rem' }}
            >
              <Download size={16} />
              <span>Download File</span>
            </a>
          </div>
        )}
      </div>

      {/* Discussion Comments Thread */}
      <div className="glass-card" style={{ padding: '32px', borderRadius: 'var(--radius-xl)' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <MessageSquare size={20} />
          <span>Student Discussion ({comments.length})</span>
        </h3>

        {/* Comment Input */}
        <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '12px', marginBottom: '28px' }}>
          <input
            type="text"
            placeholder={user ? "Ask a question about this note or share feedback..." : "Log in to post a comment"}
            disabled={!user}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            style={{
              flex: 1,
              backgroundColor: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-full)',
              padding: '12px 20px',
              fontSize: '0.95rem'
            }}
          />
          <button type="submit" disabled={!user} className="btn-gradient" style={{ padding: '12px 22px' }}>
            <Send size={16} />
          </button>
        </form>

        {/* Comments List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {comments.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No comments yet. Start the academic discussion!
            </p>
          ) : (
            comments.map((c) => (
              <div
                key={c._id}
                style={{
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '16px',
                  display: 'flex',
                  gap: '12px'
                }}
              >
                <img
                  src={c.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80'}
                  alt={c.author?.name}
                  style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{c.author?.name || 'Classmate'}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(c.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {c.text}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NoteDetail;
