import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../context/I18nContext';
import { Activity, ShieldAlert, Heart, ExternalLink, PhoneCall, Lock } from 'lucide-react';

export default function Footer() {
  const { isDark } = useTheme();
  const { t } = useI18n();

  return (
    <footer
      style={{
        background: isDark ? '#060911' : '#F1F5F9',
        borderTop: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.22)'}`,
        padding: '3.5rem 1.5rem 2.5rem',
        marginTop: 'auto',
        color: isDark ? '#94A3B8' : '#475569',
        fontSize: '0.88rem'
      }}
    >
      <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
        {/* Main Footer Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '2.5rem',
            marginBottom: '3rem'
          }}
        >
          {/* Brand Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '0.65rem',
                  background: 'linear-gradient(135deg, #0EA5E9 0%, #6366F1 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(14, 165, 233, 0.3)'
                }}
              >
                <Activity size={20} color="#FFFFFF" />
              </div>
              <span
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  color: isDark ? '#F8FAFC' : '#0F172A'
                }}
              >
                Neuro<span style={{ color: '#38BDF8' }}>Guard</span>
              </span>
            </div>
            <p style={{ lineHeight: 1.6, maxWidth: '320px' }}>
              Advanced machine-learning platform providing interpretable cerebrovascular stroke risk screening and clinical factor attribution.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#38BDF8', fontSize: '0.8rem', fontWeight: 600 }}>
              <Lock size={14} />
              <span>Zero-Telemetry Local Privacy Model</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 style={{ color: isDark ? '#F8FAFC' : '#0F172A', marginBottom: '1rem', fontSize: '0.95rem', fontWeight: 700 }}>
              Navigation & Clinical Tools
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <li>
                <Link to="/" style={{ color: 'inherit', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#38BDF8'} onMouseLeave={(e) => e.target.style.color = 'inherit'}>
                  Clinical Overview
                </Link>
              </li>
              <li>
                <Link to="/assessment" style={{ color: 'inherit', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#38BDF8'} onMouseLeave={(e) => e.target.style.color = 'inherit'}>
                  Stroke Risk Assessment
                </Link>
              </li>
              <li>
                <Link to="/model-info" style={{ color: 'inherit', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#38BDF8'} onMouseLeave={(e) => e.target.style.color = 'inherit'}>
                  SHAP Interpretability & Metrics
                </Link>
              </li>
              <li>
                <Link to="/dashboard" style={{ color: 'inherit', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#38BDF8'} onMouseLeave={(e) => e.target.style.color = 'inherit'}>
                  Patient Analytics Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Emergency Protocols */}
          <div>
            <h4 style={{ color: '#FB7185', marginBottom: '1rem', fontSize: '0.95rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <PhoneCall size={16} />
              Emergency Stroke Helplines
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ background: isDark ? 'rgba(244, 63, 94, 0.08)' : 'rgba(244, 63, 94, 0.1)', padding: '0.75rem 1rem', borderRadius: '0.65rem', border: '1px solid rgba(244, 63, 94, 0.2)' }}>
                <div style={{ fontWeight: 700, color: '#FB7185', fontSize: '0.9rem' }}>India: 112 / 108</div>
                <div style={{ fontSize: '0.76rem', color: isDark ? '#94A3B8' : '#64748B' }}>National Emergency Response Services</div>
              </div>
              <div style={{ background: isDark ? 'rgba(244, 63, 94, 0.08)' : 'rgba(244, 63, 94, 0.1)', padding: '0.75rem 1rem', borderRadius: '0.65rem', border: '1px solid rgba(244, 63, 94, 0.2)' }}>
                <div style={{ fontWeight: 700, color: '#FB7185', fontSize: '0.9rem' }}>United States: 911</div>
                <div style={{ fontSize: '0.76rem', color: isDark ? '#94A3B8' : '#64748B' }}>Immediate Emergency Dispatch</div>
              </div>
            </div>
          </div>
        </div>

        {/* Mandatory Medical Disclaimer Banner */}
        <div
          style={{
            background: isDark ? 'rgba(30, 41, 59, 0.5)' : '#FFFFFF',
            border: `1px solid ${isDark ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.35)'}`,
            borderRadius: '1rem',
            padding: '1.25rem 1.5rem',
            marginBottom: '2.5rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '1rem'
          }}
        >
          <ShieldAlert size={24} color="#F59E0B" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <h5 style={{ color: '#F59E0B', fontWeight: 700, fontSize: '0.92rem', marginBottom: '0.35rem' }}>
              {t('disclaimerTitle')}
            </h5>
            <p style={{ fontSize: '0.82rem', lineHeight: 1.55, color: isDark ? '#CBD5E1' : '#475569' }}>
              {t('disclaimerText')} Always consult a board-certified neurologist or primary care physician for clinical diagnosis, treatment plans, or emergency care.
            </p>
          </div>
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            paddingTop: '1.5rem',
            borderTop: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(148, 163, 184, 0.2)'}`,
            fontSize: '0.8rem'
          }}
        >
          <div>
            © {new Date().getFullYear()} NeuroGuard Healthcare Technologies. Built for clinical transparency & research.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#38BDF8' }}>
            <span>Powered by Explainable AI & SHAP</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
