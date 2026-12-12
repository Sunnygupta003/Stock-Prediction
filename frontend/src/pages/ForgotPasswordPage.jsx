import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { authAPI } from '../services/api';
import { Mail, ArrowLeft, KeyRound, CheckCircle2 } from 'lucide-react';

export default function ForgotPasswordPage() {
  const { isDark } = useTheme();
  const { addToast } = useToast();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [resetUrl, setResetUrl] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      addToast({ title: 'Email Required', message: 'Please enter your email address.', type: 'warning' });
      return;
    }

    setLoading(true);
    try {
      const response = await authAPI.forgotPassword({ email });
      setSubmitted(true);
      if (response.data?.data?.resetUrl) {
        setResetUrl(response.data.data.resetUrl);
      }
      addToast({
        title: 'Reset Link Generated',
        message: 'A password reset token has been generated. Check server console or the link below.',
        type: 'success'
      });
    } catch (err) {
      addToast({
        title: 'Request Failed',
        message: err.response?.data?.message || 'Could not process request.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        minHeight: '75vh',
        alignItems: 'center',
        gap: '2.5rem',
        padding: '1rem 0'
      }}
    >
      {/* Left Column: Visual */}
      <div
        className="glass-panel"
        style={{
          position: 'relative',
          borderRadius: '1.25rem',
          overflow: 'hidden',
          minHeight: '420px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          padding: '2.5rem',
          background: `url('/images/auth_neural.jpg') center/cover no-repeat`,
          boxShadow: 'var(--shadow-lg)'
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(6, 9, 17, 0.92) 0%, rgba(6, 9, 17, 0.3) 100%)' }} />
        <div style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ color: '#38BDF8', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
            Account Security
          </div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFFFFF', lineHeight: 1.25 }}>
            Restoring Access to Your Clinical History
          </h2>
          <p style={{ color: '#CBD5E1', fontSize: '0.92rem', marginTop: '0.5rem', lineHeight: 1.5 }}>
            Secure one-time tokens ensure your private cardiovascular assessments remain protected.
          </p>
        </div>
      </div>

      {/* Right Column: Form */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel"
        style={{ padding: '2.5rem', borderRadius: '1.25rem' }}
      >
        <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#38BDF8', fontSize: '0.85rem', fontWeight: 600, marginBottom: '1.5rem' }}>
          <ArrowLeft size={16} />
          <span>Back to Sign In</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '0.65rem', background: 'rgba(14, 165, 233, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38BDF8' }}>
            <KeyRound size={20} />
          </div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Forgot Password</h2>
        </div>
        <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
          Enter your registered email address to generate a secure password reset link.
        </p>

        {submitted ? (
          <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '0.85rem', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#34D399', fontWeight: 700 }}>
              <CheckCircle2 size={20} />
              <span>Reset Link Generated</span>
            </div>
            <p style={{ fontSize: '0.86rem', color: isDark ? '#E2E8F0' : '#334155', lineHeight: 1.5 }}>
              Since no external SMTP mail server is attached in this development environment, the reset token was logged to the backend console. You can also click directly below:
            </p>
            {resetUrl && (
              <a
                href={resetUrl}
                className="btn btn-primary"
                style={{ width: '100%', fontSize: '0.9rem', padding: '0.75rem' }}
              >
                Proceed to Reset Password
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">
                <span>Email Address</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  className="form-input"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Mail size={18} color="#64748B" style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.85rem', marginTop: '0.5rem' }}
            >
              {loading ? 'Generating Token...' : 'Generate Password Reset Link'}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
