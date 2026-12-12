import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { Eye, EyeOff, Lock, Mail, User, ArrowRight, ShieldCheck, Activity, Sparkles, Check, AlertCircle } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    age: '',
    gender: 'Male',
    terms: false
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  // Password strength calculator
  const calculateStrength = (pass) => {
    let score = 0;
    if (!pass) return { score: 0, label: '', color: '#64748B' };
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[a-z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 2) return { score: 1, label: 'Weak', color: '#FB7185' };
    if (score === 3 || score === 4) return { score: 2, label: 'Moderate', color: '#F59E0B' };
    return { score: 3, label: 'Strong', color: '#34D399' };
  };

  const strength = calculateStrength(formData.password);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.password) {
      addToast({ title: 'Incomplete', message: 'Please fill in all required fields.', type: 'warning' });
      return;
    }

    if (formData.password.length < 8) {
      addToast({ title: 'Weak Password', message: 'Password must be at least 8 characters long.', type: 'warning' });
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      addToast({ title: 'Mismatch', message: 'Passwords do not match.', type: 'warning' });
      return;
    }

    if (!formData.terms) {
      addToast({ title: 'Terms Required', message: 'Please accept the clinical educational terms.', type: 'warning' });
      return;
    }

    setLoading(true);
    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        age: formData.age ? Number(formData.age) : undefined,
        gender: formData.gender
      });

      addToast({ title: 'Welcome to NeuroGuard', message: 'Account created successfully.', type: 'success' });
      navigate('/dashboard');
    } catch (err) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      addToast({
        title: 'Registration Error',
        message: err.response?.data?.message || 'Could not register user. Try another email address.',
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
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        minHeight: '82vh',
        alignItems: 'center',
        gap: '3rem',
        padding: '1.5rem 0'
      }}
    >
      {/* Left Column: Visual */}
      <div
        className="glass-panel"
        style={{
          position: 'relative',
          borderRadius: '1.5rem',
          overflow: 'hidden',
          minHeight: '560px',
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

        {/* Quotes & Benefits */}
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
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(14, 165, 233, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38BDF8' }}>
              <Sparkles size={20} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>Zero Data Tracking</div>
              <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#F8FAFC' }}>Local Clinical Storage</div>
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
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34D399' }}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>PDF Reports</div>
              <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#F8FAFC' }}>Doctor-Ready Clinical Summaries</div>
            </div>
          </div>

          <p style={{ color: '#E2E8F0', fontSize: '0.9rem', fontStyle: 'italic', lineHeight: 1.5, marginTop: '0.5rem', textShadow: '0 2px 4px rgba(0,0,0,0.6)' }}>
            "Early identification of cerebrovascular risk markers saves brain tissue and empowers healthy longevity."
          </p>
        </div>
      </div>

      {/* Right Column: Registration Form */}
      <motion.div
        animate={shake ? { x: [-10, 10, -8, 8, -4, 4, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="glass-panel"
        style={{ padding: '2.5rem', borderRadius: '1.5rem' }}
      >
        <div style={{ marginBottom: '1.75rem' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.025em', marginBottom: '0.35rem' }}>
            Create Patient Account
          </h2>
          <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.92rem' }}>
            Track stroke risk over time with explainable AI and clinical PDF reports.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Full Name */}
          <div className="floating-input-wrapper">
            <input
              type="text"
              id="name"
              name="name"
              placeholder=" "
              value={formData.name}
              onChange={handleChange}
              required
            />
            <label htmlFor="name">Full Name</label>
            <User size={18} color="#64748B" style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
          </div>

          {/* Email */}
          <div className="floating-input-wrapper">
            <input
              type="email"
              id="email"
              name="email"
              placeholder=" "
              value={formData.email}
              onChange={handleChange}
              required
            />
            <label htmlFor="email">Email Address</label>
            <Mail size={18} color="#64748B" style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
          </div>

          {/* Age & Gender Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.35rem' }}>
            <div className="floating-input-wrapper" style={{ marginBottom: 0 }}>
              <input
                type="number"
                id="age"
                name="age"
                placeholder=" "
                min="1"
                max="120"
                value={formData.age}
                onChange={handleChange}
              />
              <label htmlFor="age">Age (Optional)</label>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="form-select"
                style={{ padding: '0.95rem 1rem' }}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Password */}
          <div className="floating-input-wrapper" style={{ marginBottom: '0.5rem' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              id="password"
              name="password"
              placeholder=" "
              value={formData.password}
              onChange={handleChange}
              required
            />
            <label htmlFor="password">Password (Min 8 chars)</label>
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{ position: 'absolute', right: '0.85rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {/* Password Strength Meter */}
          {formData.password && (
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.35rem' }}>
                <span style={{ color: '#94A3B8' }}>Strength:</span>
                <span style={{ fontWeight: 700, color: strength.color }}>{strength.label}</span>
              </div>
              <div style={{ height: '4px', background: 'rgba(148, 163, 184, 0.2)', borderRadius: '2px', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${(strength.score / 3) * 100}%`,
                    background: strength.color,
                    transition: 'width 0.3s ease, background 0.3s ease'
                  }}
                />
              </div>
            </div>
          )}

          {/* Confirm Password */}
          <div className="floating-input-wrapper">
            <input
              type={showPassword ? 'text' : 'password'}
              id="confirmPassword"
              name="confirmPassword"
              placeholder=" "
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />
            <label htmlFor="confirmPassword">Confirm Password</label>
          </div>

          {/* Terms & Conditions Checkbox */}
          <div style={{ marginBottom: '1.75rem', fontSize: '0.85rem' }}>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', cursor: 'pointer', color: isDark ? '#CBD5E1' : '#475569' }}>
              <input
                type="checkbox"
                name="terms"
                checked={formData.terms}
                onChange={handleChange}
                style={{ accentColor: '#0EA5E9', width: '16px', height: '16px', marginTop: '2px' }}
                required
              />
              <span>
                I acknowledge that NeuroGuard provides educational screening estimates and does not constitute a diagnostic medical consultation.
              </span>
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.9rem', fontSize: '1rem' }}
          >
            {loading ? (
              <span>Creating Account...</span>
            ) : (
              <>
                <span>Register & Continue</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.88rem', color: isDark ? '#94A3B8' : '#64748B' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#38BDF8', fontWeight: 600 }}>
            Sign In
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
