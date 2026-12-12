import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Button from './ui/Button';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('NeuroGuard Clinical Error Boundary Caught Exception:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '70vh',
            textAlign: 'center',
            padding: '2rem'
          }}
        >
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '1.25rem',
              background: 'rgba(244, 63, 94, 0.15)',
              border: '1px solid rgba(244, 63, 94, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FB7185',
              marginBottom: '1.5rem',
              boxShadow: '0 0 25px rgba(244, 63, 94, 0.25)'
            }}
          >
            <AlertTriangle size={36} />
          </div>

          <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>
            Application Runtime Notice
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '480px', lineHeight: 1.6, margin: '0 0 1.75rem 0', fontSize: '0.95rem' }}>
            A temporary client-side error occurred. Your clinical data and session remain safely intact on our secure server.
          </p>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button
              variant="primary"
              onClick={() => window.location.reload()}
              icon={RefreshCw}
            >
              Reload Interface
            </Button>
            <Button
              variant="secondary"
              onClick={this.handleReset}
              icon={Home}
            >
              Return to Portal Home
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
