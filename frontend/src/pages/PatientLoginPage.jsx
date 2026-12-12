/**
 * NeuroGuard — Patient Login Page
 * Split-screen layout (Left brain image + medical quote, Right glassmorphism form)
 */

import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import {
  Eye,
  EyeOff,
  Lock,
  User,
  ArrowRight,
  Activity,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Stethoscope
} from 'lucide-react';

export default function PatientLoginPage() {
  const { login } = useAuth();
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const from = location.state?.from?.pathname || '/patient/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      addToast({
        title: 'Missing Fields',
        message: 'Please enter your Patient ID or Email along with your password.',
        type: 'warning'
      });
      return;
    }

    setLoading(true);
    try {
      const user = await login(cleanId, password);
      addToast({
        title: 'Welcome Back, ' + (user.name || 'Patient'),
        message: 'Patient clinical workspace loaded successfully.',
        type: 'success'
      });
      navigate(from, { replace: true });
    } catch (err) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        'Authentication failed. Please verify your Patient ID/Email and password.';
      addToast({
        title: 'Login Failed',
        message: errMsg,
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const fillDemoPatient = () => {
    setIdentifier('NG-P-000001');
    setPassword('Password@123');
    addToast({
      title: 'Demo Patient Loaded',
      message: 'ID: NG-P-000001 (Robert Chen). Click Sign In to enter dashboard.',
      type: 'info'
    });
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        minHeight: '80vh',
        alignItems: 'center',
        gap: '2.5rem',
        padding: '1.5rem 0'
      }}
    >
      {/* Left Column: Split-Screen Hero Image + Medical Quote */}
      <div
        className="glass-panel"
        style={{
          position: 'relative',
          borderRadius: '1.75rem',
          overflow: 'hidden',
          minHeight: '560px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '2.5rem',
          backgroundImage: `url('/images/auth_neural.jpg')`,
          backgroundPosition: 'center',
          backgroundSize: 'cover',
          backgroundRepeat: 'no-repeat',
          boxShadow: 'var(--shadow-lg)'
        }}
      >
        {/* Dark Cinematic Gradient Overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(6, 9, 17, 0.72) 0%, rgba(6, 9, 17, 0.45) 40%, rgba(6, 9, 17, 0.94) 100%)'
          }}
        />

        {/* Top Header Badge */}
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '0.65rem',
                background: 'linear-gradient(135deg, #0EA5E9, #2563EB)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 14px rgba(14, 165, 233, 0.4)'
              }}
            >
              <Activity size={20} color="#FFF" />
            </div>
            <span style={{ fontWeight: 800, fontSize: '1.15rem', color: '#FFF' }}>
              Neuro<span style={{ color: '#38BDF8' }}>Guard</span>
            </span>
          </div>

          <span
            className="badge badge-cyan"
            style={{
              padding: '0.4rem 0.85rem',
              fontSize: '0.78rem',
              backdropFilter: 'blur(10px)',
              background: 'rgba(14, 165, 233, 0.2)'
            }}
          >
            Patient Portal
          </span>
        </div>

        {/* Middle Feature Highlights */}
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '0.9rem', maxWidth: '380px' }}>
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              borderRadius: '1rem',
              padding: '1rem 1.25rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
              <ShieldCheck size={18} color="#38BDF8" />
              <span style={{ fontSize: '0.86rem', fontWeight: 600, color: '#F8FAFC' }}>
                Your Unique Patient ID
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#94A3B8', lineHeight: 1.5 }}>
              Use your permanent <code style={{ color: '#38BDF8', fontWeight: 600 }}>NG-P-xxxxxx</code> code for instant access to your health records.
            </p>
          </div>

          <div
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(148, 163, 184, 0.18)',
              borderRadius: '1rem',
              padding: '1rem 1.25rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
              <Sparkles size={18} color="#A78BFA" />
              <span style={{ fontSize: '0.86rem', fontWeight: 600, color: '#F8FAFC' }}>
                Explainable Risk Insights
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#94A3B8', lineHeight: 1.5 }}>
              SHAP feature attribution charts show exactly what factors influence your cardiovascular health.
            </p>
          </div>
        </div>

        {/* Bottom Medical Quote */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            borderTop: '1px solid rgba(255, 255, 255, 0.14)',
            paddingTop: '1.25rem'
          }}
        >
          <blockquote style={{ margin: 0, fontStyle: 'italic', fontSize: '0.98rem', color: '#E2E8F0', lineHeight: 1.5 }}>
            "The greatest medicine of all is teaching people how not to need it."
          </blockquote>
          <p style={{ margin: '0.4rem 0 0', fontSize: '0.82rem', color: '#38BDF8', fontWeight: 600 }}>
            — Hippocrates, Father of Modern Medicine
          </p>
        </div>
      </div>

      {/* Right Column: Glassmorphism Login Form */}
      <motion.div
        animate={shake ? { x: [-10, 10, -8, 8, -4, 4, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="glass-panel"
        style={{
          borderRadius: '1.75rem',
          padding: '2.5rem',
          boxShadow: 'var(--shadow-xl)',
          border: '1px solid var(--border-color)',
          background: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.85)'
        }}
      >
        <div style={{ marginBottom: '1.8rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
            <span className="badge badge-cyan" style={{ fontSize: '0.74rem' }}>
              Patient Authentication
            </span>
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em', margin: 0 }}>
            Patient Sign In
          </h2>
          <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.92rem', marginTop: '0.35rem' }}>
            Access your stroke risk assessments, historical trends, and explainable AI reports.
          </p>
        </div>

        {/* Quick Demo Credentials Box */}
        <div
          onClick={fillDemoPatient}
          style={{
            cursor: 'pointer',
            padding: '0.75rem 1rem',
            borderRadius: '0.85rem',
            background: 'rgba(14, 165, 233, 0.08)',
            border: '1px dashed rgba(14, 165, 233, 0.35)',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            transition: 'background 0.2s ease'
          }}
        >
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#38BDF8' }}>
              💡 Click to Autofill Demo Patient
            </div>
            <div style={{ fontSize: '0.74rem', color: isDark ? '#94A3B8' : '#64748B' }}>
              ID: <strong>NG-P-000001</strong> • Pass: <strong>Password@123</strong>
            </div>
          </div>
          <span style={{ fontSize: '0.78rem', color: '#38BDF8', fontWeight: 600 }}>Use Demo →</span>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Field Label: "Patient ID or Email" */}
          <div>
            <label
              htmlFor="patient-identifier"
              style={{
                display: 'block',
                fontSize: '0.88rem',
                fontWeight: 600,
                marginBottom: '0.45rem',
                color: isDark ? '#F1F5F9' : '#1E293B'
              }}
            >
              Patient ID or Email
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="patient-identifier"
                type="text"
                className="input-field"
                placeholder="NG-P-000001 or name@example.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                style={{
                  width: '100%',
                  paddingLeft: '2.75rem',
                  borderRadius: '0.75rem'
                }}
              />
              <User
                size={18}
                style={{
                  position: 'absolute',
                  left: '0.95rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)'
                }}
              />
            </div>
          </div>

          {/* Password with Show/Hide */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
              <label
                htmlFor="patient-password"
                style={{
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  color: isDark ? '#F1F5F9' : '#1E293B'
                }}
              >
                Password
              </label>
              <Link
                to="/forgot-password"
                style={{
                  fontSize: '0.8rem',
                  color: '#38BDF8',
                  textDecoration: 'none'
                }}
              >
                Forgot password?
              </Link>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                id="patient-password"
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="Enter your account password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                style={{
                  width: '100%',
                  paddingLeft: '2.75rem',
                  paddingRight: '2.75rem',
                  borderRadius: '0.75rem'
                }}
              />
              <Lock
                size={18}
                style={{
                  position: 'absolute',
                  left: '0.95rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)'
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '0.95rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 0
                }}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            id="patient-login-submit"
            style={{
              padding: '0.9rem',
              fontSize: '1rem',
              fontWeight: 600,
              borderRadius: '0.75rem',
              marginTop: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              background: 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)',
              boxShadow: '0 4px 18px rgba(14, 165, 233, 0.35)'
            }}
          >
            {loading ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <span>Sign In to Patient Portal</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {/* Bottom Switch Links */}
        <div
          style={{
            marginTop: '2rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
            fontSize: '0.88rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.4rem' }}>
            <span style={{ color: isDark ? '#94A3B8' : '#64748B' }}>Don't have an account?</span>
            <Link to="/patient/register" style={{ color: '#38BDF8', fontWeight: 600, textDecoration: 'none' }}>
              Create an account
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
