import React from 'react';
import { useToast } from '../context/ToastContext';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer = () => {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-wrapper">
      {toasts.map((toast) => {
        let Icon = Info;
        let iconColor = 'var(--accent-primary)';

        if (toast.type === 'success') {
          Icon = CheckCircle2;
          iconColor = 'var(--accent-emerald)';
        } else if (toast.type === 'error') {
          Icon = AlertCircle;
          iconColor = 'var(--accent-rose)';
        } else if (toast.type === 'warning') {
          Icon = AlertCircle;
          iconColor = 'var(--accent-amber)';
        }

        return (
          <div key={toast.id} className="toast-item">
            <Icon size={20} style={{ color: iconColor, flexShrink: 0 }} />
            <div style={{ flex: 1, lineHeight: 1.4 }}>{toast.message}</div>
            <button
              onClick={() => removeToast(toast.id)}
              style={{ color: 'var(--text-muted)', display: 'flex' }}
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default ToastContainer;
