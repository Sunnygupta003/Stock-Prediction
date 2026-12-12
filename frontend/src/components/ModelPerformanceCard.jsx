/**
 * NeuroGuard — Model Performance Benchmark Card
 * Displays validated clinical metrics:
 * - ROC-AUC: 0.8451
 * - Sensitivity / Recall: 0.8000 (80.0%)
 * - F1-Score: 0.2388
 * - 5-Fold Stratified CV ROC-AUC: 0.8387 ± 0.0112
 * - Dataset: 5,110 records, 4.9% positive stroke rate
 * - Transparent Limitations block
 */

import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { Brain, Award, AlertTriangle, ChevronDown, Activity, ShieldCheck, Info } from 'lucide-react';

export default function ModelPerformanceCard({ compact = false }) {
  const { isDark } = useTheme();
  const [showLimitations, setShowLimitations] = useState(false);

  const metrics = [
    { label: 'ROC-AUC', value: '0.8451', note: 'Discriminative power', highlight: '#38BDF8' },
    { label: 'Recall (Sensitivity)', value: '0.8000', note: 'True stroke catch rate', highlight: '#22C55E' },
    { label: 'F1-Score', value: '0.2388', note: 'Screening threshold balance', highlight: '#A78BFA' },
    { label: 'CV ROC-AUC', value: '0.8387 ± 0.0112', note: '5-Fold Cross-Validation', highlight: '#F59E0B' }
  ];

  return (
    <div
      className="glass-panel"
      id="model-performance-card"
      style={{
        borderRadius: '1.25rem',
        padding: compact ? '1.25rem' : '1.75rem',
        border: '1px solid rgba(56, 189, 248, 0.28)',
        background: isDark
          ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.8) 0%, rgba(10, 15, 29, 0.9) 100%)'
          : 'linear-gradient(135deg, rgba(240, 249, 255, 0.9) 0%, rgba(255, 255, 255, 0.95) 100%)',
        boxShadow: 'var(--shadow-md)',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '0.65rem',
              background: 'linear-gradient(135deg, #0EA5E9, #6366F1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(14, 165, 233, 0.35)'
            }}
          >
            <Brain size={20} color="#FFF" />
          </div>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: isDark ? '#F8FAFC' : '#0F172A' }}>
              Model Performance & Clinical Calibration
            </h3>
            <p style={{ margin: 0, fontSize: '0.78rem', color: isDark ? '#94A3B8' : '#64748B' }}>
              Fedesoriano Stroke Dataset • 5,110 records (4.9% positive stroke cohort)
            </p>
          </div>
        </div>

        <span
          className="badge badge-cyan"
          style={{ padding: '0.35rem 0.75rem', fontSize: '0.74rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
        >
          <Award size={13} />
          Validated
        </span>
      </div>

      {/* Metric Cards Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '0.85rem',
          marginBottom: '1rem'
        }}
      >
        {metrics.map((m, idx) => (
          <div
            key={idx}
            style={{
              padding: '0.9rem',
              borderRadius: '0.85rem',
              background: isDark ? 'rgba(6, 9, 17, 0.55)' : 'rgba(255, 255, 255, 0.8)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ fontSize: '0.74rem', color: isDark ? '#94A3B8' : '#64748B', fontWeight: 600 }}>
              {m.label}
            </div>
            <div
              style={{
                fontSize: m.value.length > 7 ? '1.15rem' : '1.4rem',
                fontWeight: 800,
                color: m.highlight,
                fontFamily: 'monospace',
                margin: '0.25rem 0'
              }}
            >
              {m.value}
            </div>
            <div style={{ fontSize: '0.7rem', color: isDark ? '#64748B' : '#94A3B8' }}>
              {m.note}
            </div>
          </div>
        ))}
      </div>

      {/* Explanatory Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          fontSize: '0.78rem',
          color: isDark ? '#CBD5E1' : '#475569',
          padding: '0.65rem 0.85rem',
          borderRadius: '0.65rem',
          background: 'rgba(14, 165, 233, 0.08)',
          border: '1px solid rgba(14, 165, 233, 0.2)',
          marginBottom: '0.85rem'
        }}
      >
        <Info size={16} color="#38BDF8" style={{ flexShrink: 0 }} />
        <span>
          Calibrated to minimize false negatives in population screening. A <strong>0.80 Recall</strong> ensures 80% of actual historical stroke events are flagged for clinical review.
        </span>
      </div>

      {/* Honest Limitations Collapsible Drawer */}
      <div
        style={{
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: '0.75rem'
        }}
      >
        <button
          type="button"
          onClick={() => setShowLimitations(!showLimitations)}
          style={{
            background: 'none',
            border: 'none',
            color: '#F59E0B',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            cursor: 'pointer',
            fontSize: '0.82rem',
            fontWeight: 700,
            padding: '0.25rem 0'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <AlertTriangle size={15} color="#F59E0B" />
            <span>Honest Clinical Limitations & Class Imbalance Disclosure</span>
          </div>
          <ChevronDown
            size={16}
            style={{
              transform: showLimitations ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease'
            }}
          />
        </button>

        {showLimitations && (
          <div
            style={{
              marginTop: '0.65rem',
              padding: '0.85rem 1rem',
              borderRadius: '0.75rem',
              background: isDark ? 'rgba(245, 158, 11, 0.06)' : 'rgba(245, 158, 11, 0.08)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              fontSize: '0.78rem',
              color: isDark ? '#E2E8F0' : '#334155',
              lineHeight: 1.55
            }}
          >
            <ul style={{ paddingLeft: '1.2rem', margin: 0, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <li>
                <strong>Extreme Class Imbalance:</strong> The underlying clinical benchmark cohort contains only 249 stroke events out of 5,110 records (~4.9%).
              </li>
              <li>
                <strong>SMOTE Oversampling Impact:</strong> Synthetic minority oversampling was used during training to ensure high recall, which can elevate predicted probabilities relative to unweighted population incidence.
              </li>
              <li>
                <strong>Screening Tool, Not Diagnosis:</strong> Due to low baseline prevalence, positive predictive value (precision) remains modest (~0.14). A high score flags statistical risk to discuss with a physician, not an inevitable outcome.
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
