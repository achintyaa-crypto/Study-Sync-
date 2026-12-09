import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Flame, Award, BookOpen, Clock, Layers, Sparkles, Bookmark, ArrowRight } from 'lucide-react';
import api from '../../services/api';

export const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [myBookmarks, setMyBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsRes, userRes] = await Promise.all([
          api.get('/stats'),
          api.get('/auth/me')
        ]);
        if (statsRes.data?.success) setStats(statsRes.data.stats);
        if (userRes.data?.success) {
          setMyBookmarks(userRes.data.user.bookmarkedNotes || []);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  return (
    <div className="container" style={{ padding: '40px 24px 80px' }}>
      {/* Welcome Banner */}
      <div
        className="glass-card"
        style={{
          padding: '36px',
          borderRadius: 'var(--radius-xl)',
          background: 'var(--gradient-hero)',
          marginBottom: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '20px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <img
            src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
            alt={user?.name}
            style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--accent-primary)' }}
          />
          <div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800 }}>Welcome back, {user?.name}!</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              {user?.major} • {user?.university}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <Link to="/study-hub" className="btn-gradient">
            <Clock size={16} />
            <span>Launch Study Session</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '20px',
          marginBottom: '40px'
        }}
      >
        <div className="glass-card" style={{ padding: '24px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <div style={{ padding: '10px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.15)', color: 'var(--accent-amber)' }}>
              <Flame size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Daily Streak</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{user?.streakDays || 1} Days</div>
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '24px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <div style={{ padding: '10px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary)' }}>
              <Award size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Reputation Points</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{user?.reputationPoints || 50} pts</div>
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '24px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <div style={{ padding: '10px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)' }}>
              <BookOpen size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Saved Bookmarks</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{myBookmarks.length} Notes</div>
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '24px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <div style={{ padding: '10px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)' }}>
              <Layers size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Platform Resources</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{stats?.totalNotes || 3} Notes</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bookmarked Notes Section */}
      <div className="glass-card" style={{ padding: '32px', borderRadius: 'var(--radius-xl)' }}>
        <h3 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Bookmark size={20} style={{ color: 'var(--accent-amber)' }} />
          <span>My Bookmarked Study Resources</span>
        </h3>

        {myBookmarks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-muted)' }}>
            <p>You haven't bookmarked any study notes yet.</p>
            <Link to="/notes" className="btn-secondary" style={{ marginTop: '14px' }}>
              Explore Notes Repository
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {myBookmarks.map((note) => (
              <Link
                key={note._id}
                to={`/notes/${note._id}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px 20px',
                  backgroundColor: 'var(--bg-tertiary)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  color: 'inherit'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className="badge badge-primary">{note.courseCode}</span>
                  <span style={{ fontWeight: 600 }}>{note.title}</span>
                </div>
                <ArrowRight size={16} style={{ color: 'var(--accent-primary)' }} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
