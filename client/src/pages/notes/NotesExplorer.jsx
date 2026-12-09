import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Sparkles, ThumbsUp, Eye, BookOpen, Plus, X, ArrowRight, Layers, FileText, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';

const DEPARTMENTS = [
  { id: 'All', label: 'All Departments' },
  { id: 'Computer Science', label: '💻 Computer Science' },
  { id: 'Mathematics', label: '📐 Mathematics' },
  { id: 'Electrical Engineering', label: '⚡ Electrical' },
  { id: 'Mechanical Engineering', label: '⚙️ Mechanical' }
];

export const NotesExplorer = () => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [semanticMode, setSemanticMode] = useState(true);

  const fetchNotes = async (searchQuery = query, dept = selectedDept) => {
    setLoading(true);
    try {
      const params = {};
      if (searchQuery.trim()) params.query = searchQuery.trim();
      if (dept !== 'All') params.department = dept;

      const res = await api.get('/notes', { params });
      if (res.data?.success) {
        setNotes(res.data.notes);
      }
    } catch (error) {
      console.error('Error fetching notes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotes(query, selectedDept);
    }, 250);
    return () => clearTimeout(timer);
  }, [query, selectedDept]);

  const handleClear = () => {
    setQuery('');
    fetchNotes('', selectedDept);
  };

  return (
    <div className="container" style={{ padding: '40px 24px 80px' }}>
      {/* Hero Header */}
      <div style={{ textAlign: 'center', maxWidth: '750px', margin: '0 auto 36px' }}>
        <span className="badge badge-primary" style={{ marginBottom: '14px' }}>
          <Sparkles size={14} style={{ color: 'var(--accent-cyan)' }} />
          <span>AI-Powered Knowledge Vault</span>
        </span>
        <h1 style={{ fontSize: '2.6rem', fontWeight: 800, letterSpacing: '-0.5px', marginBottom: '12px' }}>
          Explore Verified <span className="text-gradient">Study Resources</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', lineHeight: 1.6 }}>
          Search lecture notes, formula sheets, and past exams indexed with semantic AI vector search.
        </p>
      </div>

      {/* Prominent High-Contrast Search Console */}
      <div
        className="glass-card"
        style={{
          maxWidth: '860px',
          margin: '0 auto 40px',
          padding: '24px 28px',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-lg), 0 0 30px rgba(99, 102, 241, 0.15)',
          border: '1px solid var(--border-focus)'
        }}
      >
        {/* Main Search Input Box */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            backgroundColor: 'var(--bg-secondary)',
            border: '2px solid var(--accent-primary)',
            borderRadius: 'var(--radius-full)',
            padding: '8px 12px 8px 22px',
            boxShadow: '0 4px 20px rgba(99, 102, 241, 0.2)',
            transition: 'all var(--transition-fast)'
          }}
        >
          <Search size={22} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
          
          <input
            type="text"
            placeholder="Search topics, codes (e.g. CS201, DP, Paging), or formulas..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              fontSize: '1.05rem',
              fontWeight: 500,
              color: 'var(--text-primary)',
              backgroundColor: 'transparent',
              border: 'none',
              outline: 'none',
              padding: '6px 0'
            }}
          />

          {query && (
            <button
              onClick={handleClear}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-tertiary)',
                color: 'var(--text-muted)',
                border: 'none',
                cursor: 'pointer'
              }}
              title="Clear search"
            >
              <X size={16} />
            </button>
          )}

          <button
            onClick={() => fetchNotes(query, selectedDept)}
            className="btn-gradient hide-mobile"
            style={{ padding: '10px 22px', fontSize: '0.92rem', borderRadius: 'var(--radius-full)' }}
          >
            <span>Search</span>
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Filters & AI Mode Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-color)'
          }}
        >
          {/* Department Filter Chips */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {DEPARTMENTS.map((dept) => {
              const isSelected = selectedDept === dept.id;
              return (
                <button
                  key={dept.id}
                  onClick={() => setSelectedDept(dept.id)}
                  style={{
                    padding: '7px 15px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    backgroundColor: isSelected ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                    color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
                    border: isSelected ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                    boxShadow: isSelected ? '0 2px 10px rgba(99, 102, 241, 0.3)' : 'none',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)'
                  }}
                >
                  {dept.label}
                </button>
              );
            })}
          </div>

          {/* AI Semantic Search Status Tag */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 14px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'rgba(6, 182, 212, 0.12)',
              border: '1px solid rgba(6, 182, 212, 0.3)',
              color: 'var(--accent-cyan)',
              fontSize: '0.82rem',
              fontWeight: 600
            }}
            title="Semantic AI understands context and synonyms across documents"
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: 'var(--accent-cyan)',
                boxShadow: '0 0 8px var(--accent-cyan)'
              }}
            />
            <Sparkles size={14} />
            <span>AI Semantic Vectors Active</span>
          </div>
        </div>
      </div>

      {/* Header Bar with Count & Upload Action */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Showing <strong style={{ color: 'var(--text-primary)' }}>{notes.length}</strong> {notes.length === 1 ? 'verified note' : 'verified notes'}
          {selectedDept !== 'All' && <span> in <strong>{selectedDept}</strong></span>}
          {query && <span> matching <em>"{query}"</em></span>}
        </div>

        <Link to="/upload" className="btn-gradient" style={{ padding: '9px 18px', fontSize: '0.88rem' }}>
          <Plus size={16} />
          <span>Upload New Note</span>
        </Link>
      </div>

      {/* Resource Cards Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--accent-primary)', fontSize: '1.05rem', fontWeight: 600 }}>
          ⚡ Searching knowledge base with semantic AI...
        </div>
      ) : notes.length === 0 ? (
        <div className="glass-card" style={{ padding: '60px 20px', textAlign: 'center', borderRadius: 'var(--radius-xl)' }}>
          <BookOpen size={48} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
          <h3 style={{ fontSize: '1.25rem', marginBottom: '8px', fontWeight: 700 }}>No matching notes found</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '24px', maxWidth: '420px', margin: '0 auto 24px' }}>
            Try searching with broader terms, or be the first contributor to share notes on this topic!
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            {query && (
              <button onClick={handleClear} className="btn-secondary" style={{ padding: '10px 20px' }}>
                Clear Filters
              </button>
            )}
            <Link to="/upload" className="btn-gradient" style={{ padding: '10px 22px' }}>
              Upload Note
            </Link>
          </div>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '24px'
          }}
        >
          {notes.map((note) => (
            <Link
              key={note._id}
              to={`/notes/${note._id}`}
              className="glass-card"
              style={{
                padding: '24px',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                color: 'inherit',
                textDecoration: 'none',
                position: 'relative'
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <span className="badge badge-primary" style={{ fontWeight: 700, letterSpacing: '0.5px' }}>
                    {note.courseCode}
                  </span>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      padding: '3px 8px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-tertiary)',
                      color: 'var(--text-muted)'
                    }}
                  >
                    {note.fileType || 'PDF'}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, lineHeight: 1.4, marginBottom: '10px', color: 'var(--text-primary)' }}>
                  {note.title}
                </h3>

                <p
                  style={{
                    fontSize: '0.9rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.55,
                    marginBottom: '16px',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}
                >
                  {note.description}
                </p>

                {/* Tags */}
                {note.tags && note.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '18px' }}>
                    {note.tags.slice(0, 3).map((tag, tIdx) => (
                      <span
                        key={tIdx}
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--accent-cyan)',
                          background: 'rgba(6, 182, 212, 0.1)',
                          border: '1px solid rgba(6, 182, 212, 0.2)',
                          padding: '3px 9px',
                          borderRadius: 'var(--radius-sm)',
                          fontWeight: 500
                        }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Card Footer Info */}
              <div
                style={{
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.85rem',
                  color: 'var(--text-muted)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <img
                    src={note.author?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80'}
                    alt={note.author?.name}
                    style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {note.author?.name || 'Achintya Anand'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-primary)', fontWeight: 600 }}>
                    <ThumbsUp size={14} />
                    {note.upvotesCount || 0}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Eye size={14} />
                    {note.viewsCount || 0}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotesExplorer;
