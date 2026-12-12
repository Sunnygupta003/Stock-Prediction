import React from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

export default function Button({
  children,
  variant = 'primary', // 'primary' | 'secondary' | 'indigo' | 'emerald' | 'danger' | 'outline' | 'ghost'
  size = 'md', // 'sm' | 'md' | 'lg'
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  disabled = false,
  className = '',
  onClick,
  type = 'button',
  style = {},
  ...props
}) {
  const sizeStyles = {
    sm: { padding: '0.45rem 0.9rem', fontSize: '0.82rem', borderRadius: '0.6rem', gap: '0.4rem' },
    md: { padding: '0.75rem 1.4rem', fontSize: '0.94rem', borderRadius: '0.75rem', gap: '0.55rem' },
    lg: { padding: '0.95rem 1.85rem', fontSize: '1.05rem', borderRadius: '0.85rem', gap: '0.65rem' }
  };

  const variantStyles = {
    primary: {
      background: 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)',
      color: '#FFFFFF',
      boxShadow: '0 4px 18px rgba(14, 165, 233, 0.32)',
      border: 'none'
    },
    indigo: {
      background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
      color: '#FFFFFF',
      boxShadow: '0 4px 18px rgba(99, 102, 241, 0.32)',
      border: 'none'
    },
    emerald: {
      background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
      color: '#FFFFFF',
      boxShadow: '0 4px 18px rgba(16, 185, 129, 0.32)',
      border: 'none'
    },
    danger: {
      background: 'linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)',
      color: '#FFFFFF',
      boxShadow: '0 4px 18px rgba(244, 63, 94, 0.32)',
      border: 'none'
    },
    secondary: {
      background: 'var(--bg-surface-elevated)',
      color: 'var(--text-primary)',
      border: '1px solid var(--border-light)'
    },
    outline: {
      background: 'transparent',
      color: 'var(--text-primary)',
      border: '1px solid var(--border-light)'
    },
    ghost: {
      background: 'transparent',
      color: 'var(--text-secondary)',
      border: 'none'
    }
  };

  const selectedSize = sizeStyles[size] || sizeStyles.md;
  const selectedVariant = variantStyles[variant] || variantStyles.primary;

  return (
    <motion.button
      type={type}
      whileHover={!disabled && !loading ? { scale: 1.02 } : {}}
      whileTap={!disabled && !loading ? { scale: 0.98 } : {}}
      transition={{ duration: 0.15 }}
      disabled={disabled || loading}
      onClick={onClick}
      className={`btn ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 600,
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        transition: 'all 0.2s ease',
        ...selectedSize,
        ...selectedVariant,
        ...style
      }}
      {...props}
    >
      {loading ? (
        <Loader2 size={size === 'sm' ? 14 : size === 'lg' ? 20 : 16} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
      ) : (
        Icon && <Icon size={size === 'sm' ? 14 : size === 'lg' ? 20 : 17} />
      )}
      {children}
      {!loading && IconRight && <IconRight size={size === 'sm' ? 14 : size === 'lg' ? 20 : 17} />}
    </motion.button>
  );
}
