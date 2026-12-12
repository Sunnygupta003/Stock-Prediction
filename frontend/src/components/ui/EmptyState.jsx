import React from 'react';
import { motion } from 'framer-motion';
import Button from './Button';

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionVariant = 'primary',
  className = '',
  style = {}
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`empty-state ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '3rem 1.5rem',
        borderRadius: '1.25rem',
        background: 'var(--bg-surface-glass)',
        border: '1px dashed var(--border-light)',
        gap: '1rem',
        ...style
      }}
    >
      {Icon && (
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.15) 0%, rgba(99, 102, 241, 0.15) 100%)',
            border: '1px solid var(--border-glow)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#38BDF8',
            marginBottom: '0.25rem'
          }}
        >
          <Icon size={28} />
        </div>
      )}

      {title && (
        <h4 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
          {title}
        </h4>
      )}

      {description && (
        <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', maxWidth: '420px', margin: 0, lineHeight: 1.5 }}>
          {description}
        </p>
      )}

      {actionLabel && onAction && (
        <Button variant={actionVariant} onClick={onAction} style={{ marginTop: '0.5rem' }}>
          {actionLabel}
        </Button>
      )}
    </motion.div>
  );
}
