import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck, Activity, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      addToast({ title: 'Missing Fields', message: 'Please enter both email and password.', type: 'warning' });
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      addToast({ title: 'Welcome Back', message: 'Successfully authenticated to NeuroGuard.', type: 'success' });
      navigate('/dashboard');
    } catch (err) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      addToast({
        title: 'Authentication Failed',
        message: err.response?.data?.message || 'Invalid email or password. Try demo@neuroguard.com / Demo@1234',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = () => {
    setEmail('demo@neuroguard.com');
    setPassword('Demo@1234');
    addToast({ title: 'Demo Credentials Loaded', message: 'Ready to sign in as Dr. Alex Reynolds.', type: 'info' });
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        minHeight: '78vh',
        alignItems: 'center',
        gap: '3rem',
        padding: '1.5rem 0'
      }}
    >
      {/* Left Column: Cinematic Visual & Stat Cards */}
      <div
        className="glass-panel"
        style={{
          position: 'relative',
          borderRadius: '1.5rem',
          overflow: 'hidden',
          minHeight: '500px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '2.5rem',
          background: `url('/images/auth_neural.jpg') center/cover no-repeat`,
          boxShadow: 'var(--shadow-lg)'
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(6, 9, 17, 0.94) 0%, rgba(6, 9, 17, 0.45) 50%, rgba(6, 9, 17, 0.25) 100%)' }} />

        {/* Top Header Badge */}
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '0.5rem', background: 'linear-gradient(135deg, #0EA5E9, #6366F1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Activity size={18} color="#FFF" />
          </div>
          <span style={{ fontWeight: 800, letterSpacing: '-0.02em', fontSize: '1.1rem', color: '#FFF' }}>
            Neuro<span style={{ color: '#38BDF8' }}>Guard</span>
          </span>
        </div>

        {/* Floating Glass Stat Cards */}
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(148, 163, 184, 0.22)',
              borderRadius: '1rem',
              padding: '1rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              maxWidth: '360px'
            }}
          >
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34D399' }}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>Model Reliability</div>
              <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#F8FAFC' }}>0.845 ROC-AUC Validation</div>
            </div>
          </div>

          <div
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(148, 163, 184, 0.22)',
              borderRadius: '1rem',
              padding: '1rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              maxWidth: '360px'
            }}
          >
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(14, 165, 233, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38BDF8' }}>
              <Sparkles size={20} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>Interpretability</div>
              <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#F8FAFC' }}>Individual SHAP Attribution</div>
            </div>
          </div>

          <p style={{ color: '#E2E8F0', fontSize: '0.9rem', fontStyle: 'italic', lineHeight: 1.5, marginTop: '0.5rem', textShadow: '0 2px 4px rgba(0,0,0,0.6)' }}>
            "Cerebrovascular risk prevention begins with personalized, interpretable data."
          </p>
        </div>
      </div>

      {/* Right Column: Form */}
      <motion.div
        animate={shake ? { x: [-10, 10, -8, 8, -4, 4, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="glass-panel"
        style={{ padding: '2.75rem', borderRadius: '1.5rem' }}
      >
        <div style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.025em', marginBottom: '0.35rem' }}>
            Welcome Back
          </h2>
          <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.92rem' }}>
            Sign in to access your stroke risk assessments and clinical tracking.
          </p>
        </div>

        {/* Demo Fast Login Helper */}
        <div
          onClick={fillDemoAccount}
          style={{
            background: isDark ? 'rgba(14, 165, 233, 0.1)' : 'rgba(14, 165, 233, 0.08)',
            border: '1px dashed rgba(56, 189, 248, 0.4)',
            borderRadius: '0.75rem',
            padding: '0.75rem 1rem',
            marginBottom: '1.5rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#38BDF8' }}>
              Click here to load Demo Account
            </div>
            <div style={{ fontSize: '0.76rem', color: isDark ? '#94A3B8' : '#64748B' }}>
              demo@neuroguard.com • 5 seeded longitudinal assessments
            </div>
          </div>
          <Sparkles size={16} color="#38BDF8" />
        </div>

        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div className="floating-input-wrapper">
            <input
              type="email"
              id="email"
              placeholder=" "
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <label htmlFor="email">Email Address</label>
            <Mail size={18} color="#64748B" style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
          </div>

          {/* Password */}
          <div className="floating-input-wrapper">
            <input
              type={showPassword ? 'text' : 'password'}
              id="password"
              placeholder=" "
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <label htmlFor="password">Password</label>
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{ position: 'absolute', right: '0.85rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {/* Remember Me & Forgot Password */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem', fontSize: '0.85rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: isDark ? '#CBD5E1' : '#475569' }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ accentColor: '#0EA5E9', width: '16px', height: '16px' }}
              />
              <span>Remember me</span>
            </label>

            <Link to="/forgot-password" style={{ color: '#38BDF8', fontWeight: 600 }}>
              Forgot password?
            </Link>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.9rem', fontSize: '1rem' }}
          >
            {loading ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.88rem', color: isDark ? '#94A3B8' : '#64748B' }}>
          Don't have an account yet?{' '}
          <Link to="/register" style={{ color: '#38BDF8', fontWeight: 600 }}>
            Create free account
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
