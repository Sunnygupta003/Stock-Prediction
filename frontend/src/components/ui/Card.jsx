import React from 'react';
import { motion } from 'framer-motion';

export default function Card({
  children,
  variant = 'glass', // 'glass' | 'gradient' | 'elevated' | 'outline'
  accent = 'none', // 'none' | 'cyan' | 'indigo' | 'emerald' | 'amber' | 'rose'
  interactive = false,
  className = '',
  onClick,
  style = {},
  ...props
}) {
  const accentBorders = {
    none: 'var(--border-subtle)',
    cyan: 'rgba(56, 189, 248, 0.45)',
    indigo: 'rgba(99, 102, 241, 0.45)',
    emerald: 'rgba(16, 185, 129, 0.45)',
    amber: 'rgba(245, 158, 11, 0.45)',
    rose: 'rgba(244, 63, 94, 0.45)'
  };

  const variantStyles = {
    glass: {
      background: 'var(--bg-surface-glass)',
      backdropFilter: 'blur(18px)',
      WebkitBackdropFilter: 'blur(18px)',
      boxShadow: 'var(--shadow-md)'
    },
    gradient: {
      background: 'var(--grad-card)',
      backdropFilter: 'blur(18px)',
      WebkitBackdropFilter: 'blur(18px)',
      boxShadow: 'var(--shadow-md)'
    },
    elevated: {
      background: 'var(--bg-surface-elevated)',
      boxShadow: 'var(--shadow-lg)'
    },
    outline: {
      background: 'transparent',
      boxShadow: 'none'
    }
  };

  const Component = interactive ? motion.div : 'div';
  const motionProps = interactive
    ? {
        whileHover: { y: -4, borderColor: accent !== 'none' ? accentBorders[accent] : 'var(--border-glow)' },
        transition: { duration: 0.2, ease: 'easeOut' }
      }
    : {};

  return (
    <Component
      onClick={onClick}
      className={`card ${interactive ? 'glass-panel-interactive' : ''} ${className}`}
      style={{
        borderRadius: '1.125rem',
        padding: '1.5rem',
        border: `1px solid ${accentBorders[accent] || accentBorders.none}`,
        cursor: interactive ? 'pointer' : 'default',
        transition: 'border-color 0.25s ease, box-shadow 0.25s ease',
        ...variantStyles[variant],
        ...style
      }}
      {...motionProps}
      {...props}
    >
      {children}
    </Component>
  );
}
