import React from 'react';

export default function Badge({
  children,
  variant = 'cyan', // 'cyan' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate'
  size = 'md', // 'sm' | 'md'
  dot = false,
  icon: Icon,
  className = '',
  style = {},
  ...props
}) {
  const variantStyles = {
    cyan: {
      background: 'rgba(14, 165, 233, 0.14)',
      color: '#38BDF8',
      border: '1px solid rgba(56, 189, 248, 0.28)'
    },
    indigo: {
      background: 'rgba(99, 102, 241, 0.14)',
      color: '#818CF8',
      border: '1px solid rgba(129, 140, 248, 0.28)'
    },
    emerald: {
      background: 'rgba(16, 185, 129, 0.14)',
      color: '#34D399',
      border: '1px solid rgba(52, 211, 153, 0.28)'
    },
    amber: {
      background: 'rgba(245, 158, 11, 0.14)',
      color: '#FBBF24',
      border: '1px solid rgba(251, 191, 36, 0.28)'
    },
    rose: {
      background: 'rgba(244, 63, 94, 0.14)',
      color: '#FB7185',
      border: '1px solid rgba(251, 113, 133, 0.28)'
    },
    slate: {
      background: 'rgba(148, 163, 184, 0.14)',
      color: '#94A3B8',
      border: '1px solid rgba(148, 163, 184, 0.24)'
    }
  };

  const dotColors = {
    cyan: '#38BDF8',
    indigo: '#818CF8',
    emerald: '#34D399',
    amber: '#FBBF24',
    rose: '#FB7185',
    slate: '#94A3B8'
  };

  const sizeStyles = {
    sm: { padding: '0.25rem 0.55rem', fontSize: '0.72rem', borderRadius: '0.5rem', gap: '0.35rem' },
    md: { padding: '0.38rem 0.8rem', fontSize: '0.8rem', borderRadius: '0.6rem', gap: '0.45rem' }
  };

  const selectedVariant = variantStyles[variant] || variantStyles.cyan;
  const selectedSize = sizeStyles[size] || sizeStyles.md;

  return (
    <span
      className={`badge badge-${variant} ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        fontWeight: 600,
        letterSpacing: '0.02em',
        lineHeight: 1,
        ...selectedSize,
        ...selectedVariant,
        ...style
      }}
      {...props}
    >
      {dot && (
        <span
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: dotColors[variant] || '#38BDF8',
            display: 'inline-block'
          }}
        />
      )}
      {Icon && <Icon size={size === 'sm' ? 12 : 14} />}
      {children}
    </span>
  );
}
