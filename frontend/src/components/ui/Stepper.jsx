import React from 'react';
import { Check } from 'lucide-react';

export default function Stepper({
  steps = [],
  currentStep = 0,
  onStepClick,
  accent = 'cyan', // 'cyan' | 'indigo'
  className = '',
  style = {}
}) {
  const accentColor = accent === 'indigo' ? '#818CF8' : '#38BDF8';
  const activeRing = accent === 'indigo' ? 'rgba(99, 102, 241, 0.35)' : 'rgba(14, 165, 233, 0.35)';

  return (
    <div
      className={`stepper ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        position: 'relative',
        padding: '0.5rem 0',
        ...style
      }}
    >
      {steps.map((step, idx) => {
        const isCompleted = idx < currentStep;
        const isActive = idx === currentStep;
        const label = typeof step === 'object' ? step.label : step;

        return (
          <React.Fragment key={idx}>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
                position: 'relative',
                zIndex: 2,
                cursor: onStepClick && idx <= currentStep ? 'pointer' : 'default'
              }}
              onClick={() => onStepClick && idx <= currentStep && onStepClick(idx)}
            >
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  transition: 'all 0.3s ease',
                  background: isCompleted
                    ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                    : isActive
                    ? `linear-gradient(135deg, ${accent === 'indigo' ? '#6366F1' : '#0EA5E9'} 0%, ${accent === 'indigo' ? '#8B5CF6' : '#2563EB'} 100%)`
                    : 'var(--bg-surface-elevated)',
                  color: isCompleted || isActive ? '#FFFFFF' : 'var(--text-muted)',
                  border: isCompleted || isActive ? 'none' : '1px solid var(--border-light)',
                  boxShadow: isActive ? `0 0 0 4px ${activeRing}` : 'none'
                }}
              >
                {isCompleted ? <Check size={18} /> : idx + 1}
              </div>

              {label && (
                <span
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: isActive ? 700 : 500,
                    color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {label}
                </span>
              )}
            </div>

            {idx < steps.length - 1 && (
              <div
                style={{
                  flex: 1,
                  height: '2px',
                  background: idx < currentStep ? 'linear-gradient(90deg, #10B981 0%, #34D399 100%)' : 'var(--border-subtle)',
                  margin: '0 0.5rem',
                  position: 'relative',
                  top: label ? '-13px' : '0',
                  transition: 'background 0.3s ease'
                }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
