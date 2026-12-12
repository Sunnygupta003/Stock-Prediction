import React, { useEffect, useState } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

export default function Gauge({
  value = 0, // 0 to 1 (or 0 to 100)
  title = 'Estimated Screening Risk Score',
  subtitle = 'This is a statistical estimate from an educational model, not a medical diagnosis.',
  size = 280,
  showBadge = true,
  className = '',
  style = {}
}) {
  // Normalize value to 0..100
  const normalizedValue = value > 1 ? Math.min(Math.max(value, 0), 100) : Math.min(Math.max(value * 100, 0), 100);

  // Animated spring for the percentage number
  const springValue = useSpring(0, { stiffness: 60, damping: 20 });
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    springValue.set(normalizedValue);
  }, [normalizedValue, springValue]);

  useEffect(() => {
    const unsubscribe = springValue.on('change', (latest) => {
      setDisplayValue(Math.round(latest * 10) / 10);
    });
    return () => unsubscribe();
  }, [springValue]);

  // Risk categorization:
  // Low Risk: < 15% (Emerald)
  // Moderate Risk: 15% - 40% (Amber)
  // Higher Risk: >= 40% (Rose)
  let riskTier = 'Low Risk';
  let tierColor = '#10B981';
  let tierBadgeBg = 'rgba(16, 185, 129, 0.15)';
  let tierBorder = 'rgba(52, 211, 153, 0.4)';

  if (normalizedValue >= 40) {
    riskTier = 'Higher Predicted Risk';
    tierColor = '#F43F5E';
    tierBadgeBg = 'rgba(244, 63, 94, 0.15)';
    tierBorder = 'rgba(251, 113, 133, 0.4)';
  } else if (normalizedValue >= 15) {
    riskTier = 'Moderate Predicted Risk';
    tierColor = '#F59E0B';
    tierBadgeBg = 'rgba(245, 158, 11, 0.15)';
    tierBorder = 'rgba(251, 191, 36, 0.4)';
  }

  // Semicircle parameters
  const strokeWidth = 18;
  const radius = (size - strokeWidth * 2) / 2;
  const center = size / 2;
  const circumference = Math.PI * radius; // Half-circle circumference
  const strokeDashoffset = circumference - (normalizedValue / 100) * circumference;

  return (
    <div
      className={`gauge-container ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '1.5rem',
        ...style
      }}
    >
      {title && (
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>
          {title}
        </h3>
      )}

      {/* SVG Semicircular Arc */}
      <div style={{ position: 'relative', width: size, height: size / 2 + 30, overflow: 'visible' }}>
        <svg width={size} height={size / 2 + 20} viewBox={`0 0 ${size} ${size / 2 + 20}`} style={{ overflow: 'visible' }}>
          <defs>
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#F43F5E" />
            </linearGradient>
            <filter id="gaugeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Background Track Arc */}
          <path
            d={`M ${strokeWidth} ${center} A ${radius} ${radius} 0 0 1 ${size - strokeWidth} ${center}`}
            fill="none"
            stroke="var(--border-light)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />

          {/* Active Gradient Arc with Spring Animation */}
          <motion.path
            d={`M ${strokeWidth} ${center} A ${radius} ${radius} 0 0 1 ${size - strokeWidth} ${center}`}
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            filter="url(#gaugeGlow)"
          />
        </svg>

        {/* Center Numbers */}
        <div
          style={{
            position: 'absolute',
            bottom: '10px',
            left: 0,
            right: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
          }}
        >
          <div
            style={{
              fontSize: '3.2rem',
              fontWeight: 800,
              fontFamily: 'var(--font-heading)',
              color: tierColor,
              lineHeight: 1,
              letterSpacing: '-0.03em'
            }}
          >
            {displayValue.toFixed(1)}%
          </div>

          {showBadge && (
            <div
              style={{
                marginTop: '0.6rem',
                padding: '0.35rem 0.95rem',
                borderRadius: '2rem',
                background: tierBadgeBg,
                border: `1px solid ${tierBorder}`,
                color: tierColor,
                fontWeight: 700,
                fontSize: '0.85rem',
                letterSpacing: '0.02em',
                boxShadow: `0 0 16px ${tierBadgeBg}`
              }}
            >
              {riskTier}
            </div>
          )}
        </div>
      </div>

      {subtitle && (
        <p
          style={{
            fontSize: '0.82rem',
            color: 'var(--text-muted)',
            maxWidth: '380px',
            marginTop: '1.25rem',
            lineHeight: 1.45
          }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
