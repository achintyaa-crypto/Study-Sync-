import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle, Clock, AlertTriangle, ArrowRight, ArrowLeft } from 'lucide-react';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';

const DEFAULT_TASKS = [
  { id: '1', title: 'Complete Dynamic Programming 0/1 Knapsack practice', courseCode: 'CS201', priority: 'urgent', status: 'todo', dueDate: 'Tomorrow' },
  { id: '2', title: 'Read Operating Systems Virtual Memory Paging Chapter', courseCode: 'CS301', priority: 'normal', status: 'in-progress', dueDate: 'Aug 26' },
  { id: '3', title: 'Derive SVD Matrix Decomposition Theorem', courseCode: 'MATH101', priority: 'normal', status: 'mastered', dueDate: 'Completed' }
];

export const KanbanBoard = () => {
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem('studysync_kanban');
    return saved ? JSON.parse(saved) : DEFAULT_TASKS;
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [priority, setPriority] = useState('normal');
  const { addToast } = useToast();

  const saveTasks = (newTasks) => {
    setTasks(newTasks);
    localStorage.setItem('studysync_kanban', JSON.stringify(newTasks));
  };

  const addTask = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      addToast('Please enter a task title', 'error');
      return;
    }

    const newTask = {
      id: Date.now().toString(),
      title: title.trim(),
      courseCode: courseCode ? courseCode.toUpperCase() : 'GENERAL',
      priority,
      status: 'todo',
      dueDate: 'This Week'
    };

    saveTasks([newTask, ...tasks]);
    setTitle('');
    setCourseCode('');
    setModalOpen(false);
    addToast('🎯 Study milestone added!', 'success');
  };

  const moveTask = (taskId, newStatus) => {
    const updated = tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t));
    saveTasks(updated);
    addToast(`Task moved to ${newStatus}`, 'info');
  };

  const deleteTask = (taskId) => {
    const updated = tasks.filter((t) => t.id !== taskId);
    saveTasks(updated);
    addToast('Task removed', 'info');
  };

  const columns = [
    { id: 'todo', label: 'To-Do (Upcoming)', color: 'var(--accent-primary)', count: tasks.filter((t) => t.status === 'todo').length },
    { id: 'in-progress', label: 'In-Progress (Active)', color: 'var(--accent-amber)', count: tasks.filter((t) => t.status === 'in-progress').length },
    { id: 'mastered', label: 'Mastered (Completed)', color: 'var(--accent-emerald)', count: tasks.filter((t) => t.status === 'mastered').length }
  ];

  return (
    <div>
      {/* Action Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Study Milestone Kanban</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Organize your semester syllabus into actionable milestones.</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-gradient" style={{ padding: '8px 18px', fontSize: '0.88rem' }}>
          <Plus size={16} />
          <span>Add Milestone</span>
        </button>
      </div>

      {/* Columns Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '20px',
          alignItems: 'flex-start'
        }}
      >
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          return (
            <div
              key={col.id}
              className="glass-card"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-lg)',
                padding: '20px',
                minHeight: '400px'
              }}
            >
              {/* Column Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '16px',
                  paddingBottom: '10px',
                  borderBottom: `2px solid ${col.color}`
                }}
              >
                <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>{col.label}</h4>
                <span className="badge" style={{ backgroundColor: 'var(--bg-tertiary)' }}>{col.count}</span>
              </div>

              {/* Tasks List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {colTasks.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '30px 0' }}>
                    No tasks in this lane
                  </div>
                ) : (
                  colTasks.map((t) => (
                    <div
                      key={t.id}
                      style={{
                        backgroundColor: 'var(--bg-tertiary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        padding: '16px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span className="badge badge-primary" style={{ fontSize: '0.72rem' }}>{t.courseCode}</span>
                        {t.priority === 'urgent' && (
                          <span style={{ fontSize: '0.72rem', color: 'var(--accent-rose)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '2px' }}>
                            <AlertTriangle size={12} /> URGENT
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {t.title}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '4px' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.dueDate}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {col.id !== 'todo' && (
                            <button
                              onClick={() => moveTask(t.id, col.id === 'mastered' ? 'in-progress' : 'todo')}
                              style={{ color: 'var(--text-muted)', padding: '2px' }}
                              title="Move Left"
                            >
                              <ArrowLeft size={14} />
                            </button>
                          )}
                          {col.id !== 'mastered' && (
                            <button
                              onClick={() => moveTask(t.id, col.id === 'todo' ? 'in-progress' : 'mastered')}
                              style={{ color: 'var(--accent-primary)', padding: '2px' }}
                              title="Move Right"
                            >
                              <ArrowRight size={14} />
                            </button>
                          )}
                          <button
                            onClick={() => deleteTask(t.id)}
                            style={{ color: 'var(--accent-rose)', padding: '2px' }}
                            title="Delete Task"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Task Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Study Milestone">
        <form onSubmit={addTask} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
              Milestone Title
            </label>
            <input
              type="text"
              placeholder="e.g. Master Graph Dijkstra Algorithm proofs"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)'
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                Course Code
              </label>
              <input
                type="text"
                placeholder="e.g. CS201"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)'
                }}
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary" style={{ padding: '10px 20px' }}>
              Cancel
            </button>
            <button type="submit" className="btn-gradient" style={{ padding: '10px 24px' }}>
              Create Milestone
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default KanbanBoard;
