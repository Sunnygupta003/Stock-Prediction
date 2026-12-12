import React, { useState } from 'react';

export default function Avatar({
  src,
  alt = '',
  name = '',
  size = 'md', // 'sm' | 'md' | 'lg' | 'xl'
  status, // 'online' | 'busy' | 'offline'
  className = '',
  style = {}
}) {
  const [imgError, setImgError] = useState(false);

  const sizeMap = {
    sm: { width: '32px', height: '32px', fontSize: '0.78rem' },
    md: { width: '42px', height: '42px', fontSize: '0.92rem' },
    lg: { width: '56px', height: '56px', fontSize: '1.25rem' },
    xl: { width: '84px', height: '84px', fontSize: '1.8rem' }
  };

  const getInitials = (str) => {
    if (!str) return 'NG';
    const parts = str.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const dimensions = sizeMap[size] || sizeMap.md;

  const statusColors = {
    online: '#10B981',
    busy: '#F59E0B',
    offline: '#64748B'
  };

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        ...dimensions,
        ...style
      }}
      className={`avatar ${className}`}
    >
      {src && !imgError ? (
        <img
          src={src}
          alt={alt || name}
          onError={() => setImgError(true)}
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            objectFit: 'cover',
            border: '2px solid var(--border-light)'
          }}
        />
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.25) 0%, rgba(99, 102, 241, 0.25) 100%)',
            border: '2px solid rgba(56, 189, 248, 0.3)',
            color: '#38BDF8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontFamily: 'var(--font-heading)'
          }}
        >
          {getInitials(name || alt)}
        </div>
      )}

      {status && (
        <span
          style={{
            position: 'absolute',
            bottom: size === 'sm' ? '-1px' : '1px',
            right: size === 'sm' ? '-1px' : '1px',
            width: size === 'sm' ? '8px' : size === 'xl' ? '16px' : '11px',
            height: size === 'sm' ? '8px' : size === 'xl' ? '16px' : '11px',
            borderRadius: '50%',
            backgroundColor: statusColors[status] || statusColors.online,
            border: '2px solid var(--bg-surface)'
          }}
        />
      )}
    </div>
  );
}
