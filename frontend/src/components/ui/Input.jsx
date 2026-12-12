import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';

export default function Input({
  label,
  floating = true,
  type = 'text',
  value,
  onChange,
  name,
  id,
  placeholder = ' ',
  error,
  helperText,
  icon: Icon,
  disabled = false,
  required = false,
  accent = 'cyan', // 'cyan' | 'indigo'
  className = '',
  style = {},
  ...props
}) {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const inputId = id || name || `input-${Math.random().toString(36).substr(2, 9)}`;
  const isPassword = type === 'password';
  const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type;
  const hasValue = value !== undefined && value !== null && value !== '';

  const accentColor = accent === 'indigo' ? '#818CF8' : '#38BDF8';
  const accentShadow = accent === 'indigo' ? 'rgba(99, 102, 241, 0.25)' : 'rgba(14, 165, 233, 0.25)';

  return (
    <motion.div
      animate={error ? { x: [-6, 6, -4, 4, -2, 2, 0] } : {}}
      transition={{ duration: 0.4 }}
      style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', width: '100%', position: 'relative', ...style }}
      className={`input-group ${className}`}
    >
      <div style={{ position: 'relative', width: '100%' }}>
        {Icon && (
          <div
            style={{
              position: 'absolute',
              left: '1rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: isFocused ? accentColor : 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              pointerEvents: 'none',
              zIndex: 2,
              transition: 'color 0.2s ease'
            }}
          >
            <Icon size={18} />
          </div>
        )}

        <input
          id={inputId}
          name={name}
          type={effectiveType}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          placeholder={floating ? ' ' : placeholder}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={{
            width: '100%',
            padding: floating
              ? Icon ? '1.5rem 1rem 0.6rem 2.8rem' : '1.5rem 1rem 0.6rem 1rem'
              : Icon ? '0.85rem 1rem 0.85rem 2.8rem' : '0.85rem 1rem',
            paddingRight: isPassword ? '2.8rem' : '1rem',
            background: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: `1px solid ${error ? 'var(--rose-primary)' : isFocused ? accentColor : 'var(--border-light)'}`,
            borderRadius: '0.85rem',
            fontSize: '0.96rem',
            outline: 'none',
            boxShadow: isFocused ? `0 0 0 3px ${accentShadow}` : 'none',
            transition: 'border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease',
            boxSizing: 'border-box'
          }}
          {...props}
        />

        {floating && label && (
          <label
            htmlFor={inputId}
            style={{
              position: 'absolute',
              left: Icon ? '2.8rem' : '1rem',
              top: isFocused || hasValue ? '0.45rem' : '50%',
              transform: isFocused || hasValue ? 'translateY(0)' : 'translateY(-50%)',
              fontSize: isFocused || hasValue ? '0.72rem' : '0.94rem',
              fontWeight: isFocused || hasValue ? 600 : 400,
              color: error ? 'var(--rose-primary)' : isFocused ? accentColor : 'var(--text-muted)',
              pointerEvents: 'none',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              letterSpacing: isFocused || hasValue ? '0.02em' : 'normal'
            }}
          >
            {label}
            {required && <span style={{ color: 'var(--rose-primary)', marginLeft: '3px' }}>*</span>}
          </label>
        )}

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{
              position: 'absolute',
              right: '0.85rem',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              padding: '0.35rem',
              borderRadius: '0.4rem'
            }}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>

      {!floating && label && (
        <label htmlFor={inputId} style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          {label} {required && <span style={{ color: 'var(--rose-primary)' }}>*</span>}
        </label>
      )}

      {error && (
        <span style={{ fontSize: '0.8rem', color: 'var(--rose-primary)', fontWeight: 500, paddingLeft: '0.25rem' }}>
          {error}
        </span>
      )}
      {!error && helperText && (
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', paddingLeft: '0.25rem' }}>
          {helperText}
        </span>
      )}
    </motion.div>
  );
}
