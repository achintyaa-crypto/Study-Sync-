import React, { useState, useEffect } from 'react';
import { Bold, Italic, Code, List, Heading, Download, Save, Copy, Check } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const DEFAULT_NOTE_CONTENT = `# 📚 Computer Science Revision Notes
## Course: CS201 Data Structures & Algorithms

### 1. Dynamic Programming Master Formula
For 0/1 Knapsack problem with capacity \`W\` and \`N\` items:
\`\`\`
dp[i][w] = max(dp[i-1][w], val[i] + dp[i-1][w - wt[i]])
\`\`\`

### 2. Key Binary Tree Invariants
* In-order traversal of BST yields elements in strictly sorted ascending order.
* AVL Tree balance factor = \`height(left) - height(right)\` must be in \`{-1, 0, 1}\`.

### 3. Exam Action Checklist:
- [x] Review Dijkstra vs Bellman-Ford
- [ ] Solve 3 graph topological sort problems
- [ ] Memorize Amortized complexity derivations
`;

export const MarkdownPad = () => {
  const [content, setContent] = useState(() => {
    return localStorage.getItem('studysync_notepad') || DEFAULT_NOTE_CONTENT;
  });
  const [copied, setCopied] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    localStorage.setItem('studysync_notepad', content);
  }, [content]);

  const insertSyntax = (prefix, suffix = '') => {
    const textarea = document.getElementById('sync-markdown-editor');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.substring(start, end);
    const replacement = `${prefix}${selected || 'text'}${suffix}`;

    const newContent = content.substring(0, start) + replacement + content.substring(end);
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + (selected.length || 4));
    }, 0);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    addToast('📋 Notes copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadFile = (extension) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StudySync_Notes_${new Date().toISOString().slice(0, 10)}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
    addToast(`💾 Downloaded notes as .${extension}`, 'success');
  };

  return (
    <div className="glass-card" style={{ padding: '24px', borderRadius: 'var(--radius-xl)' }}>
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          paddingBottom: '16px',
          borderBottom: '1px solid var(--border-color)',
          marginBottom: '20px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            onClick={() => insertSyntax('### ')}
            className="btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.85rem' }}
            title="Heading"
          >
            <Heading size={16} />
          </button>
          <button
            onClick={() => insertSyntax('**', '**')}
            className="btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.85rem' }}
            title="Bold"
          >
            <Bold size={16} />
          </button>
          <button
            onClick={() => insertSyntax('*', '*')}
            className="btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.85rem' }}
            title="Italic"
          >
            <Italic size={16} />
          </button>
          <button
            onClick={() => insertSyntax('`', '`')}
            className="btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.85rem' }}
            title="Inline Code"
          >
            <Code size={16} />
          </button>
          <button
            onClick={() => insertSyntax('\n* ')}
            className="btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.85rem' }}
            title="Bullet List"
          >
            <List size={16} />
          </button>
        </div>

        {/* Export and Sync Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Save size={14} /> Auto-Saved
          </span>
          <button
            onClick={copyToClipboard}
            className="btn-secondary"
            style={{ padding: '6px 14px', fontSize: '0.85rem' }}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            onClick={() => downloadFile('md')}
            className="btn-gradient"
            style={{ padding: '6px 16px', fontSize: '0.85rem' }}
          >
            <Download size={16} />
            <span>Export .MD</span>
          </button>
        </div>
      </div>

      {/* Editor Textarea */}
      <textarea
        id="sync-markdown-editor"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={18}
        placeholder="Type or paste your Markdown notes here..."
        style={{
          width: '100%',
          backgroundColor: 'var(--bg-tertiary)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '20px',
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.95rem',
          lineHeight: 1.6,
          resize: 'vertical'
        }}
      />
    </div>
  );
};

export default MarkdownPad;
