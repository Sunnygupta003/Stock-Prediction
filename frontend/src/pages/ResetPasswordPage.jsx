import React, { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { authAPI } from '../services/api';
import { Lock, Eye, EyeOff, CheckCircle2, ArrowRight } from 'lucide-react';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const { addToast } = useToast();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      addToast({ title: 'Invalid Token', message: 'No reset token found in URL.', type: 'error' });
      return;
    }
    if (newPassword.length < 8) {
      addToast({ title: 'Weak Password', message: 'Password must be at least 8 characters.', type: 'warning' });
      return;
    }
    if (newPassword !== confirmPassword) {
      addToast({ title: 'Mismatch', message: 'Passwords do not match.', type: 'warning' });
      return;
    }

    setLoading(true);
    try {
      await authAPI.resetPassword({ token, newPassword });
      setSuccess(true);
      addToast({
        title: 'Password Updated',
        message: 'Your password has been reset successfully. You can now log in.',
        type: 'success'
      });
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      addToast({
        title: 'Reset Failed',
        message: err.response?.data?.message || 'Invalid or expired token.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: '460px',
        margin: '2rem auto',
        width: '100%'
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel"
        style={{ padding: '2.5rem', borderRadius: '1.25rem' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '0.65rem', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#818CF8' }}>
            <Lock size={20} />
          </div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Create New Password</h2>
        </div>
        <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
          Choose a strong password containing uppercase, lowercase, and numeric characters.
        </p>

        {success ? (
          <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '0.85rem', padding: '1.5rem', textAlign: 'center' }}>
            <CheckCircle2 size={32} color="#34D399" style={{ margin: '0 auto 0.75rem' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#34D399', marginBottom: '0.5rem' }}>Password Reset Complete!</h3>
            <p style={{ fontSize: '0.86rem', color: isDark ? '#E2E8F0' : '#334155', marginBottom: '1.25rem' }}>
              Redirecting you to the sign-in page...
            </p>
            <Link to="/login" className="btn btn-primary" style={{ width: '100%' }}>
              <span>Go to Sign In</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Min 8 characters (A-Z, a-z, 0-9)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: 'absolute', right: '0.85rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading || !token}
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.85rem', marginTop: '0.5rem' }}
            >
              {loading ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
