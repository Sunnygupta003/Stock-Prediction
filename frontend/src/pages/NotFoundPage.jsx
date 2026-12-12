import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { AlertCircle, Home, Activity } from 'lucide-react';

export default function NotFoundPage() {
  const { isDark } = useTheme();

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '65vh',
        textAlign: 'center',
        padding: '2rem'
      }}
    >
      <div
        style={{
          width: '72px',
          height: '72px',
          borderRadius: '1.25rem',
          background: 'rgba(244, 63, 94, 0.12)',
          border: '1px solid rgba(244, 63, 94, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FB7185',
          marginBottom: '1.5rem',
          boxShadow: 'var(--shadow-glow-rose)'
        }}
      >
        <AlertCircle size={36} />
      </div>

      <h1 style={{ fontSize: '3rem', fontWeight: 900, marginBottom: '0.5rem', letterSpacing: '-0.03em' }}>
        404 <span className="gradient-text">Not Found</span>
      </h1>
      <p style={{ color: isDark ? '#94A3B8' : '#64748B', maxWidth: '440px', lineHeight: 1.6, marginBottom: '2rem', fontSize: '1rem' }}>
        The requested clinical resource or route does not exist. Please verify the URL or return to the NeuroGuard home dashboard.
      </p>

      <div style={{ display: 'flex', gap: '1rem' }}>
        <Link to="/" className="btn btn-primary">
          <Home size={18} />
          <span>Return Home</span>
        </Link>
        <Link to="/assessment" className="btn btn-secondary">
          <Activity size={18} color="#38BDF8" />
          <span>Start Assessment</span>
        </Link>
      </div>
    </div>
  );
}
