import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export default function Toast({
  id,
  type = 'info', // 'success' | 'error' | 'warning' | 'info'
  message,
  onClose,
  duration = 4000
}) {
  const icons = {
    success: <CheckCircle2 size={18} color="#34D399" />,
    error: <AlertCircle size={18} color="#FB7185" />,
    warning: <AlertTriangle size={18} color="#FBBF24" />,
    info: <Info size={18} color="#38BDF8" />
  };

  const borders = {
    success: 'rgba(16, 185, 129, 0.4)',
    error: 'rgba(244, 63, 94, 0.4)',
    warning: 'rgba(245, 158, 11, 0.4)',
    info: 'rgba(14, 165, 233, 0.4)'
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '0.85rem 1.15rem',
        background: 'var(--bg-surface-glass)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: `1px solid ${borders[type] || borders.info}`,
        borderRadius: '0.85rem',
        boxShadow: 'var(--shadow-lg)',
        color: 'var(--text-primary)',
        fontSize: '0.9rem',
        fontWeight: 500,
        minWidth: '280px',
        maxWidth: '420px',
        pointerEvents: 'auto'
      }}
    >
      <div style={{ flexShrink: 0 }}>{icons[type] || icons.info}</div>
      <div style={{ flex: 1, lineHeight: 1.4 }}>{message}</div>
      {onClose && (
        <button
          onClick={() => onClose(id)}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: '0.2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
          aria-label="Dismiss toast"
        >
          <X size={15} />
        </button>
      )}
    </motion.div>
  );
}
