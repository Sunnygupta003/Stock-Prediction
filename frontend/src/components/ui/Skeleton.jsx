import React from 'react';

export default function Skeleton({
  variant = 'text', // 'text' | 'circle' | 'rect' | 'card'
  width,
  height,
  borderRadius,
  className = '',
  style = {}
}) {
  const getDimensions = () => {
    switch (variant) {
      case 'circle':
        return {
          width: width || '44px',
          height: height || width || '44px',
          borderRadius: '50%'
        };
      case 'rect':
        return {
          width: width || '100%',
          height: height || '120px',
          borderRadius: borderRadius || '0.75rem'
        };
      case 'card':
        return {
          width: width || '100%',
          height: height || '220px',
          borderRadius: borderRadius || '1.125rem'
        };
      case 'text':
      default:
        return {
          width: width || '100%',
          height: height || '1rem',
          borderRadius: borderRadius || '0.35rem'
        };
    }
  };

  return (
    <div
      className={`skeleton-loader ${className}`}
      style={{
        ...getDimensions(),
        background: 'linear-gradient(90deg, rgba(148, 163, 184, 0.08) 25%, rgba(148, 163, 184, 0.18) 50%, rgba(148, 163, 184, 0.08) 75%)',
        backgroundSize: '200% 100%',
        animation: 'skeleton-shimmer 1.6s infinite ease-in-out',
        ...style
      }}
    />
  );
}
