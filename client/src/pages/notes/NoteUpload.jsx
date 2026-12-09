import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export const NoteUpload = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [semester, setSemester] = useState('1');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !courseCode.trim() || !description.trim()) {
      addToast('Please fill out Title, Course Code, and Description', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('courseCode', courseCode.trim().toUpperCase());
      formData.append('courseTitle', courseTitle.trim());
      formData.append('department', department);
      formData.append('semester', semester);
      formData.append('description', description.trim());
      formData.append('tags', tags);
      if (file) {
        formData.append('file', file);
      }

      const res = await api.post('/notes', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        addToast('🎉 Study resource published with AI semantic embeddings!', 'success');
        if (res.data.duplicateWarning) {
          addToast(res.data.duplicateWarning, 'warning');
        }
        navigate(`/notes/${res.data.note._id}`);
      }
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to publish resource', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '40px 24px 80px', maxWidth: '780px' }}>
      <div style={{ textAlign: 'center', marginBottom: '36px' }}>
        <span className="badge badge-primary" style={{ marginBottom: '12px' }}>
          <Sparkles size={14} /> Contributor Portal
        </span>
        <h1 style={{ fontSize: '2.4rem', fontWeight: 800 }}>
          Share <span className="text-gradient">Study Notes & Resources</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginTop: '6px' }}>
          Upload verified summaries, past exam solutions, or code cheat-sheets to help fellow classmates.
        </p>
      </div>

      <div className="glass-card" style={{ padding: '36px', borderRadius: 'var(--radius-xl)' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          {/* File Upload Box */}
          <div>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '8px' }}>
              Attach Document (PDF, Word, TXT, Markdown, Images)
            </label>
            <label
              style={{
                border: '2px dashed var(--border-focus)',
                borderRadius: 'var(--radius-lg)',
                padding: '30px 20px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'var(--bg-tertiary)',
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'border-color var(--transition-fast)'
              }}
            >
              <input type="file" onChange={handleFileChange} style={{ display: 'none' }} accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,image/*" />
              {file ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--accent-emerald)', fontWeight: 600 }}>
                  <CheckCircle2 size={24} />
                  <span>{file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                </div>
              ) : (
                <>
                  <Upload size={32} style={{ color: 'var(--accent-primary)', marginBottom: '10px' }} />
                  <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Click or drag file here to attach</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    PDFs are automatically processed to extract textual content for AI Semantic Search
                  </span>
                </>
              )}
            </label>
          </div>

          {/* Title */}
          <div>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '6px' }}>
              Resource Title *
            </label>
            <input
              type="text"
              placeholder="e.g. Complete Dynamic Programming Cheat Sheet & Formulas"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '12px 18px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)'
              }}
            />
          </div>

          {/* Course Code & Title */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '6px' }}>
                Course Code *
              </label>
              <input
                type="text"
                placeholder="e.g. CS201"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '12px 18px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  textTransform: 'uppercase'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '6px' }}>
                Course Title
              </label>
              <input
                type="text"
                placeholder="e.g. Data Structures & Algorithms"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 18px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)'
                }}
              />
            </div>
          </div>

          {/* Department & Semester */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '6px' }}>
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 18px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)'
                }}
              >
                <option value="Computer Science">Computer Science</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Electrical Engineering">Electrical Engineering</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '6px' }}>
                Semester
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 18px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)'
                }}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '6px' }}>
              Description & Key Topics *
            </label>
            <textarea
              rows={4}
              placeholder="Provide a summary of the topics covered, theorems, and exam tips..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '12px 18px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                resize: 'vertical'
              }}
            />
          </div>

          {/* Tags */}
          <div>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '6px' }}>
              Topic Tags (comma-separated)
            </label>
            <input
              type="text"
              placeholder="e.g. algorithms, dynamic-programming, knapsack, exam-prep"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 18px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)'
              }}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="btn-gradient"
            style={{ padding: '14px 28px', fontSize: '1rem', marginTop: '10px' }}
          >
            {submitting ? 'Publishing & Indexing...' : 'Publish Study Resource'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default NoteUpload;
