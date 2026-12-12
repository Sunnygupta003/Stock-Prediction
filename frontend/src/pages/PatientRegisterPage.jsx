import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { useT } from '../context/I18nContext';
import { Button, Card, Input, Select, Badge, IdCard } from '../components/ui';
import {
  User,
  Mail,
  Phone,
  Lock,
  Calendar,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Activity,
  HeartPulse,
  Sparkles
} from 'lucide-react';

export default function PatientRegisterPage() {
  const { registerPatient } = useAuth();
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const t = useT();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    age: '',
    gender: 'Male',
    consent: true
  });

  const [loading, setLoading] = useState(false);
  const [createdUser, setCreatedUser] = useState(null);
  const [shake, setShake] = useState(false);

  const calculatePasswordStrength = (pass) => {
    if (!pass) return 0;
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[a-z]/.test(pass) && /[A-Z]/.test(pass)) score++;
    if (/\d/.test(pass)) score++;
    if (/[^a-zA-Z0-9]/.test(pass)) score++;
    return score; // 0 to 4
  };

  const passwordStrength = calculatePasswordStrength(formData.password);
  const strengthLabels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];
  const strengthColors = ['#F43F5E', '#F43F5E', '#F59E0B', '#10B981', '#10B981'];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.password || !formData.age) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      addToast({
        title: 'Missing Fields',
        message: 'Please complete all required fields.',
        type: 'warning'
      });
      return;
    }

    if (formData.password.length < 8) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      addToast({
        title: 'Password Too Short',
        message: 'Password must be at least 8 characters long.',
        type: 'warning'
      });
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      addToast({
        title: 'Password Mismatch',
        message: 'Password confirmation does not match.',
        type: 'warning'
      });
      return;
    }

    if (!formData.consent) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      addToast({
        title: 'Consent Required',
        message: 'You must grant data sharing consent to register.',
        type: 'warning'
      });
      return;
    }

    setLoading(true);
    try {
      const res = await registerPatient({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
        age: Number(formData.age),
        gender: formData.gender,
        consent: Boolean(formData.consent)
      });

      if (res?.data?.user) {
        setCreatedUser(res.data.user);
        // Trigger celebratory confetti
        try {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
          });
        } catch (e) {}

        addToast({
          title: 'Account Created Successfully',
          message: `Your permanent Patient ID is ${res.data.user.code}`,
          type: 'success'
        });
      }
    } catch (err) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      const errMsg =
        err.response?.data?.message || err.message || 'Registration failed. Please try again.';
      addToast({
        title: 'Registration Error',
        message: errMsg,
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  // SUCCESS STATE: Celebratory "Your NeuroGuard ID" card
  if (createdUser) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '80vh',
          padding: '2.5rem 1rem'
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          style={{ width: '100%', maxWidth: '480px', textAlign: 'center' }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(14, 165, 233, 0.15)',
              border: '2px solid rgba(14, 165, 233, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem',
              color: '#38BDF8'
            }}
          >
            <CheckCircle2 size={36} />
          </div>

          <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: '0 0 0.5rem 0' }}>
            {t('auth.idCelebration', 'Welcome to NeuroGuard')}
          </h2>
          <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.95rem', margin: '0 0 2rem 0' }}>
            {t('auth.idCelebrationSub', 'Your official healthcare identity has been securely generated.')}
          </p>

          <IdCard
            code={createdUser.code}
            name={createdUser.name}
            email={createdUser.email}
            role="patient"
            onCopy={() => {
              addToast({
                title: 'ID Copied to Clipboard',
                message: `${createdUser.code} copied! Use this ID to sign in anytime.`,
                type: 'success'
              });
            }}
          />

          <div style={{ marginTop: '1.75rem', width: '100%' }}>
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate('/patient/dashboard')}
              id="continue-patient-dashboard-btn"
              iconRight={ArrowRight}
              style={{ width: '100%' }}
            >
              Enter Patient Dashboard
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  // SPLIT SCREEN REGISTRATION
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        minHeight: '84vh',
        alignItems: 'center',
        gap: '2.5rem',
        padding: '1.5rem 0'
      }}
    >
      {/* Left Column: Split-Screen Hero Image + Medical Quote + Glass Floating Stats */}
      <div
        className="glass-panel"
        style={{
          position: 'relative',
          borderRadius: '1.75rem',
          overflow: 'hidden',
          minHeight: '620px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '2.5rem',
          backgroundImage: `url('/images/patient-family.jpg')`,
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
            background: 'linear-gradient(180deg, rgba(6, 9, 17, 0.4) 0%, rgba(6, 9, 17, 0.88) 100%)',
            zIndex: 1
          }}
        />

        {/* Top Floating Glass Badge */}
        <div style={{ position: 'relative', zIndex: 2 }}>
          <Badge variant="cyan" size="md" icon={ShieldCheck}>
            Patient Health Registry
          </Badge>
        </div>

        {/* Bottom Quote & Floating Card */}
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.72)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(56, 189, 248, 0.28)',
              borderRadius: '1.25rem',
              padding: '1.4rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
              <HeartPulse size={18} color="#38BDF8" />
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#38BDF8', textTransform: 'uppercase' }}>
                Preventive Cerebrovascular Care
              </span>
            </div>
            <p style={{ color: '#F8FAFC', fontSize: '0.94rem', lineHeight: 1.55, fontStyle: 'italic', margin: 0 }}>
              "Empowering patients with transparent predictive analytics to protect neurological health long before symptoms appear."
            </p>
          </div>
        </div>
      </div>

      {/* Right Column: Glass Form Card */}
      <motion.div
        animate={shake ? { x: [-10, 10, -8, 8, -4, 4, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="glass-panel border-gradient"
        style={{
          borderRadius: '1.75rem',
          padding: '2.5rem',
          boxShadow: 'var(--shadow-xl)'
        }}
      >
        <div style={{ marginBottom: '1.8rem' }}>
          <Badge variant="cyan" style={{ marginBottom: '0.6rem' }}>
            New Patient Enrollment
          </Badge>
          <h2 style={{ fontSize: '1.85rem', fontWeight: 800, margin: '0 0 0.35rem 0' }}>
            {t('auth.patientRegister')}
          </h2>
          <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.92rem', margin: 0 }}>
            Generate your secure NeuroGuard ID for instant stroke screening.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {/* Full Name */}
          <Input
            id="patient-reg-name"
            name="name"
            label={t('auth.fullName')}
            value={formData.name}
            onChange={handleChange}
            icon={User}
            accent="cyan"
            required
          />

          {/* Email */}
          <Input
            id="patient-reg-email"
            name="email"
            type="email"
            label={t('auth.email')}
            value={formData.email}
            onChange={handleChange}
            icon={Mail}
            accent="cyan"
            required
          />

          {/* Phone */}
          <Input
            id="patient-reg-phone"
            name="phone"
            type="tel"
            label="Phone Number"
            value={formData.phone}
            onChange={handleChange}
            icon={Phone}
            accent="cyan"
          />

          {/* Age & Gender Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <Input
              id="patient-reg-age"
              name="age"
              type="number"
              label="Age (Years)"
              value={formData.age}
              onChange={handleChange}
              icon={Calendar}
              accent="cyan"
              required
              min="1"
              max="120"
            />

            <Select
              id="patient-reg-gender"
              name="gender"
              label="Gender"
              value={formData.gender}
              onChange={handleChange}
              accent="cyan"
              options={[
                { value: 'Male', label: 'Male' },
                { value: 'Female', label: 'Female' },
                { value: 'Other', label: 'Other' }
              ]}
            />
          </div>

          {/* Password */}
          <div>
            <Input
              id="patient-reg-password"
              name="password"
              type="password"
              label={t('auth.password')}
              value={formData.password}
              onChange={handleChange}
              icon={Lock}
              accent="cyan"
              required
            />

            {/* Password Strength Meter */}
            {formData.password && (
              <div style={{ marginTop: '0.45rem', padding: '0 0.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: '0.75rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Strength:</span>
                  <span style={{ fontWeight: 700, color: strengthColors[passwordStrength] }}>
                    {strengthLabels[passwordStrength]}
                  </span>
                </div>
                <div style={{ height: '4px', background: 'var(--border-subtle)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${(passwordStrength / 4) * 100}%`,
                      background: strengthColors[passwordStrength],
                      transition: 'all 0.3s ease'
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <Input
            id="patient-reg-confirm-password"
            name="confirmPassword"
            type="password"
            label={t('auth.confirmPassword')}
            value={formData.confirmPassword}
            onChange={handleChange}
            icon={Lock}
            accent="cyan"
            required
          />

          {/* Consent Checkbox */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.65rem',
              padding: '0.75rem',
              borderRadius: '0.75rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <input
              type="checkbox"
              id="patient-reg-consent"
              name="consent"
              checked={formData.consent}
              onChange={handleChange}
              style={{ marginTop: '0.2rem', accentColor: '#0EA5E9', width: '16px', height: '16px', cursor: 'pointer' }}
            />
            <label htmlFor="patient-reg-consent" style={{ fontSize: '0.8rem', color: isDark ? '#94A3B8' : '#64748B', lineHeight: 1.45, cursor: 'pointer' }}>
              I agree to the <strong>Privacy Policy</strong> and grant consent for machine learning stroke risk analysis and personal health record storage.
            </label>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            id="patient-register-btn"
            loading={loading}
            iconRight={ArrowRight}
            style={{ width: '100%', marginTop: '0.5rem' }}
          >
            {t('auth.createAccountBtn')}
          </Button>

          {/* Sign In Link */}
          <div style={{ textAlign: 'center', marginTop: '0.75rem', fontSize: '0.88rem', color: isDark ? '#94A3B8' : '#64748B' }}>
            <span>{t('auth.haveAccount')}? </span>
            <Link to="/patient/login" style={{ color: '#38BDF8', fontWeight: 600, textDecoration: 'none' }}>
              {t('auth.patientSignIn')} →
            </Link>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
