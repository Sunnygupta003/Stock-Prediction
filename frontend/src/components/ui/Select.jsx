import React from 'react';
import { ChevronDown } from 'lucide-react';

export default function Select({
  label,
  value,
  onChange,
  name,
  id,
  options = [],
  error,
  helperText,
  disabled = false,
  required = false,
  accent = 'cyan',
  className = '',
  style = {},
  ...props
}) {
  const selectId = id || name || `select-${Math.random().toString(36).substr(2, 9)}`;
  const accentColor = accent === 'indigo' ? '#818CF8' : '#38BDF8';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', width: '100%', ...style }} className={`select-group ${className}`}>
      {label && (
        <label htmlFor={selectId} style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          {label} {required && <span style={{ color: 'var(--rose-primary)' }}>*</span>}
        </label>
      )}

      <div style={{ position: 'relative', width: '100%' }}>
        <select
          id={selectId}
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          style={{
            width: '100%',
            padding: '0.85rem 2.5rem 0.85rem 1rem',
            background: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: `1px solid ${error ? 'var(--rose-primary)' : 'var(--border-light)'}`,
            borderRadius: '0.85rem',
            fontSize: '0.96rem',
            outline: 'none',
            appearance: 'none',
            WebkitAppearance: 'none',
            cursor: disabled ? 'not-allowed' : 'pointer',
            transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
            boxSizing: 'border-box'
          }}
          onFocus={(e) => {
            e.target.style.borderColor = accentColor;
            e.target.style.boxShadow = `0 0 0 3px ${accent === 'indigo' ? 'rgba(99, 102, 241, 0.25)' : 'rgba(14, 165, 233, 0.25)'}`;
          }}
          onBlur={(e) => {
            e.target.style.borderColor = error ? 'var(--rose-primary)' : 'var(--border-light)';
            e.target.style.boxShadow = 'none';
          }}
          {...props}
        >
          {options.map((opt) => {
            const val = typeof opt === 'object' ? opt.value : opt;
            const text = typeof opt === 'object' ? opt.label : opt;
            return (
              <option key={val} value={val} style={{ background: 'var(--bg-surface)', color: 'var(--text-primary)' }}>
                {text}
              </option>
            );
          })}
        </select>

        <div
          style={{
            position: 'absolute',
            right: '1rem',
            top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
            color: 'var(--text-muted)'
          }}
        >
          <ChevronDown size={18} />
        </div>
      </div>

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
    </div>
  );
}
