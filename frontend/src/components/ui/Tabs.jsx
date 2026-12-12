import React from 'react';
import { motion } from 'framer-motion';

export default function Tabs({
  tabs = [],
  activeTab,
  onChange,
  accent = 'cyan', // 'cyan' | 'indigo'
  className = '',
  style = {}
}) {
  const accentColor = accent === 'indigo' ? '#818CF8' : '#38BDF8';
  const pillBg = accent === 'indigo' ? 'rgba(99, 102, 241, 0.18)' : 'rgba(14, 165, 233, 0.18)';

  return (
    <div
      className={`tabs-container ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '0.3rem',
        borderRadius: '0.85rem',
        background: 'var(--bg-surface-elevated)',
        border: '1px solid var(--border-subtle)',
        gap: '0.25rem',
        ...style
      }}
    >
      {tabs.map((tab) => {
        const id = typeof tab === 'object' ? tab.id : tab;
        const label = typeof tab === 'object' ? tab.label : tab;
        const Icon = typeof tab === 'object' ? tab.icon : null;
        const count = typeof tab === 'object' ? tab.count : null;
        const isActive = activeTab === id;

        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.55rem 1.1rem',
              borderRadius: '0.65rem',
              border: 'none',
              background: 'transparent',
              color: isActive ? accentColor : 'var(--text-secondary)',
              fontSize: '0.88rem',
              fontWeight: isActive ? 600 : 500,
              cursor: 'pointer',
              zIndex: 1,
              transition: 'color 0.2s ease'
            }}
          >
            {isActive && (
              <motion.div
                layoutId="activeTabIndicator"
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '0.65rem',
                  background: pillBg,
                  border: `1px solid ${accent === 'indigo' ? 'rgba(129, 140, 248, 0.35)' : 'rgba(56, 189, 248, 0.35)'}`,
                  zIndex: -1
                }}
                transition={{ type: 'spring', stiffness: 450, damping: 35 }}
              />
            )}
            {Icon && <Icon size={16} />}
            <span>{label}</span>
            {count !== null && count !== undefined && (
              <span
                style={{
                  fontSize: '0.72rem',
                  padding: '0.15rem 0.45rem',
                  borderRadius: '1rem',
                  background: isActive ? accentColor : 'var(--bg-surface)',
                  color: isActive ? '#FFFFFF' : 'var(--text-muted)',
                  fontWeight: 600
                }}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
