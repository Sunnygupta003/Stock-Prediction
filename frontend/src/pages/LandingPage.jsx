import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { useI18n, useT } from '../context/I18nContext';
import ThreeBrainHero from '../components/ThreeBrainHero';
import { Button, Card, Badge } from '../components/ui';
import {
  Brain,
  ShieldCheck,
  Lock,
  ArrowRight,
  ChevronDown,
  Activity,
  PhoneCall,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Award,
  FileText,
  Clock,
  HeartPulse,
  Users,
  Check,
  Eye
} from 'lucide-react';

export default function LandingPage() {
  const { isDark } = useTheme();
  const { lang } = useI18n();
  const t = useT();

  // FAQ State
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const faqs = [
    {
      q: 'How does NeuroGuard estimate stroke risk?',
      a: 'NeuroGuard evaluates 10 primary cardiovascular and biometric indicators—including age, average glucose levels, BMI, hypertension, heart disease, and smoking history—against a trained logistic regression model validated on clinical stroke datasets. It provides individual SHAP attributions explaining exactly why your risk is elevated or lowered.'
    },
    {
      q: 'What is SHAP explainability and why does it matter?',
      a: 'SHAP (SHapley Additive exPlanations) is a game-theoretic approach that assigns each clinical feature an attribution value for a specific prediction. Instead of treating AI as a "black box," SHAP shows you exactly which risk factor (e.g. blood pressure vs glucose) contributed most strongly to the assessment.'
    },
    {
      q: 'Is my medical data stored privately and securely?',
      a: 'Yes. NeuroGuard runs on an isolated architecture with no external third-party data tracking. Passwords use bcrypt hashing, sessions utilize secure JWT tokens, and your clinical assessments remain private to your account.'
    },
    {
      q: 'Can NeuroGuard diagnose a stroke?',
      a: 'No. NeuroGuard is strictly an educational risk screening tool. It does not replace computed tomography (CT), magnetic resonance imaging (MRI), or formal medical evaluation. If you experience symptoms such as facial drooping or sudden limb weakness, call emergency services immediately.'
    },
    {
      q: 'What should I do if my score indicates Higher Predicted Risk?',
      a: 'A higher predicted risk score means your collective health indicators align with cohorts historically vulnerable to stroke. We recommend downloading the generated PDF summary for your records and seeking professional medical evaluation.'
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '5.5rem', paddingBottom: '4rem' }}>
      {/* ======================================================== */}
      {/* 1. CINEMATIC HERO SECTION                                */}
      {/* ======================================================== */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          alignItems: 'center',
          gap: '3rem',
          minHeight: '76vh',
          paddingTop: '1rem'
        }}
      >
        {/* Left Column: Headline & CTAs */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}
        >
          {/* Tag Pill */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', width: 'fit-content' }}>
            <Badge variant="cyan" size="md" icon={Sparkles}>
              {t('hero.tag', 'Clinically Inspired AI')}
            </Badge>
          </div>

          {/* Hero Headline */}
          <h1
            style={{
              fontSize: 'clamp(2.4rem, 5vw, 3.8rem)',
              lineHeight: 1.12,
              fontWeight: 800,
              letterSpacing: '-0.03em'
            }}
          >
            {t('hero.headlinePrefix', 'Know Your Stroke Risk.')}{' '}
            <span className="gradient-text">{t('hero.headlineSuffix', 'Act Before It Happens.')}</span>
          </h1>

          {/* Subtext */}
          <p
            style={{
              fontSize: '1.125rem',
              color: isDark ? '#94A3B8' : '#475569',
              lineHeight: 1.6,
              maxWidth: '540px'
            }}
          >
            {t('hero.sub')}
          </p>

          {/* Primary CTA */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
              <Link to="/patient/login" id="hero-patient-login-btn">
                <Button variant="primary" size="lg" icon={Activity} iconRight={ArrowRight}>
                  {t('hero.patientCta', 'Sign In')}
                </Button>
              </Link>
              <Link to="/patient/register">
                <Button variant="secondary" size="lg" iconRight={ArrowRight}>
                  Create Free Account
                </Button>
              </Link>
            </div>
          </div>

          {/* Trust Badges */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1.5rem',
              flexWrap: 'wrap',
              paddingTop: '1.25rem',
              borderTop: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.22)'}`,
              fontSize: '0.85rem',
              color: isDark ? '#CBD5E1' : '#64748B'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <ShieldCheck size={18} color="#34D399" />
              <span>{t('hero.explainableAi', '100% Explainable AI')}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Lock size={16} color="#38BDF8" />
              <span>{t('hero.privateEncrypted', 'Private & Encrypted')}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Award size={18} color="#F59E0B" />
              <span>{t('hero.rocAucBadge', '0.84 ROC-AUC Validated')}</span>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Interactive 3D Rotating Brain */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.2, ease: 'easeOut' }}
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: '100%'
          }}
        >
          <ThreeBrainHero />
        </motion.div>
      </section>

      {/* ======================================================== */}
      {/* 2. ANIMATED STATS STRIP                                  */}
      {/* ======================================================== */}
      <section
        className="glass-panel border-gradient"
        style={{
          padding: '2.25rem 2.5rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '2rem',
          textAlign: 'center'
        }}
      >
        <div>
          <div style={{ fontSize: '2.6rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: '#38BDF8', lineHeight: 1.1 }}>
            5,110
          </div>
          <div style={{ fontSize: '0.9rem', color: isDark ? '#94A3B8' : '#64748B', marginTop: '0.4rem', fontWeight: 600 }}>
            {t('stats.records')}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '2.6rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: '#34D399', lineHeight: 1.1 }}>
            0.845
          </div>
          <div style={{ fontSize: '0.9rem', color: isDark ? '#94A3B8' : '#64748B', marginTop: '0.4rem', fontWeight: 600 }}>
            {t('stats.rocAuc')}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '2.6rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: '#818CF8', lineHeight: 1.1 }}>
            10
          </div>
          <div style={{ fontSize: '0.9rem', color: isDark ? '#94A3B8' : '#64748B', marginTop: '0.4rem', fontWeight: 600 }}>
            {t('stats.factors')}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '2.6rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: '#F59E0B', lineHeight: 1.1 }}>
            100%
          </div>
          <div style={{ fontSize: '0.9rem', color: isDark ? '#94A3B8' : '#64748B', marginTop: '0.4rem', fontWeight: 600 }}>
            {t('stats.explainable')}
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 3. HOW IT WORKS SECTION (3 STEPS WITH CONNECTING LINE)   */}
      {/* ======================================================== */}
      <section id="how-it-works" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
        <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto' }}>
          <Badge variant="cyan" style={{ marginBottom: '0.75rem' }}>
            {t('howItWorks.tag')}
          </Badge>
          <h2 style={{ fontSize: '2.3rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '0.75rem' }}>
            {t('howItWorks.title')}
          </h2>
          <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '1.05rem', lineHeight: 1.6 }}>
            {t('howItWorks.desc')}
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.75rem',
            position: 'relative'
          }}
        >
          {/* Step 1 */}
          <Card interactive accent="cyan" style={{ padding: '2.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '0.85rem',
                background: 'rgba(14, 165, 233, 0.15)',
                color: '#38BDF8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.25rem',
                border: '1px solid rgba(14, 165, 233, 0.3)'
              }}
            >
              1
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{t('howItWorks.step1Title')}</h3>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.94rem', lineHeight: 1.6 }}>
              {t('howItWorks.step1Desc')}
            </p>
          </Card>

          {/* Step 2 */}
          <Card interactive accent="indigo" style={{ padding: '2.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '0.85rem',
                background: 'rgba(99, 102, 241, 0.15)',
                color: '#818CF8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.25rem',
                border: '1px solid rgba(99, 102, 241, 0.3)'
              }}
            >
              2
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{t('howItWorks.step2Title')}</h3>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.94rem', lineHeight: 1.6 }}>
              {t('howItWorks.step2Desc')}
            </p>
          </Card>

          {/* Step 3 */}
          <Card interactive accent="emerald" style={{ padding: '2.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '0.85rem',
                background: 'rgba(16, 185, 129, 0.15)',
                color: '#34D399',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.25rem',
                border: '1px solid rgba(16, 185, 129, 0.3)'
              }}
            >
              3
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{t('howItWorks.step3Title')}</h3>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.94rem', lineHeight: 1.6 }}>
              {t('howItWorks.step3Desc')}
            </p>
          </Card>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 4. FEATURE GRID                                          */}
      {/* ======================================================== */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
        <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto' }}>
          <Badge variant="indigo" style={{ marginBottom: '0.75rem' }}>
            {t('features.tag')}
          </Badge>
          <h2 style={{ fontSize: '2.3rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '0.75rem' }}>
            {t('features.title')}
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem' }}>
          <Card interactive style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '0.75rem', background: 'rgba(14, 165, 233, 0.15)', color: '#38BDF8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={22} />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{t('features.f1Title')}</h3>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.92rem', lineHeight: 1.55 }}>
              {t('features.f1Desc')}
            </p>
          </Card>

          <Card interactive style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '0.75rem', background: 'rgba(16, 185, 129, 0.15)', color: '#34D399', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={22} />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{t('features.f2Title')}</h3>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.92rem', lineHeight: 1.55 }}>
              {t('features.f2Desc')}
            </p>
          </Card>

          <Card interactive style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '0.75rem', background: 'rgba(99, 102, 241, 0.15)', color: '#818CF8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={22} />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{t('features.f3Title')}</h3>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.92rem', lineHeight: 1.55 }}>
              {t('features.f3Desc')}
            </p>
          </Card>

          <Card interactive style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '0.75rem', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Brain size={22} />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{t('features.f4Title')}</h3>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.92rem', lineHeight: 1.55 }}>
              {t('features.f4Desc')}
            </p>
          </Card>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 5. "FOR PATIENTS" SECTION WITH PHOTO                     */}
      {/* ======================================================== */}
      <section
        id="for-patients"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '3rem',
          alignItems: 'center'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <Badge variant="cyan">{t('patients.tag')}</Badge>
          <h2 style={{ fontSize: '2.3rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
            {t('patients.title')}
          </h2>
          <p style={{ color: isDark ? '#94A3B8' : '#475569', fontSize: '1.05rem', lineHeight: 1.65 }}>
            {t('patients.desc')}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginTop: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
              <CheckCircle2 size={19} color="#34D399" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span style={{ fontWeight: 600, fontSize: '0.96rem' }}>{t('patients.point1')}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
              <CheckCircle2 size={19} color="#34D399" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span style={{ fontWeight: 600, fontSize: '0.96rem' }}>{t('patients.point2')}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
              <CheckCircle2 size={19} color="#34D399" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span style={{ fontWeight: 600, fontSize: '0.96rem' }}>{t('patients.point3')}</span>
            </div>
          </div>

          <div style={{ marginTop: '0.75rem' }}>
            <Link to="/patient/register">
              <Button variant="primary" icon={ArrowRight}>
                Join as Patient
              </Button>
            </Link>
          </div>
        </div>

        <div style={{ position: 'relative', borderRadius: '1.5rem', overflow: 'hidden', boxShadow: 'var(--shadow-lg)' }}>
          <img
            src="/images/patient-family.jpg"
            alt="Healthy senior patient with family in home environment"
            loading="lazy"
            style={{ width: '100%', height: '420px', objectFit: 'cover' }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to top, rgba(6, 9, 17, 0.85) 0%, transparent 60%)',
              display: 'flex',
              alignItems: 'flex-end',
              padding: '1.75rem'
            }}
          >
            <div>
              <div style={{ color: '#38BDF8', fontWeight: 700, fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Preventive Health
              </div>
              <div style={{ color: '#FFFFFF', fontWeight: 700, fontSize: '1.15rem' }}>
                Up to 80% of premature strokes can be prevented through timely clinical awareness.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 6. F.A.S.T. EMERGENCY STROKE PROTOCOL                    */}
      {/* ======================================================== */}
      <section
        className="glass-panel"
        style={{
          border: '1px solid rgba(244, 63, 94, 0.4)',
          background: isDark ? 'rgba(244, 63, 94, 0.06)' : 'rgba(244, 63, 94, 0.04)',
          borderRadius: '1.5rem',
          padding: '2.5rem',
          boxShadow: 'var(--shadow-glow-rose)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <AlertTriangle size={20} color="#FB7185" />
              <span style={{ color: '#FB7185', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.85rem' }}>
                {t('fast.tag')}
              </span>
            </div>
            <h2 style={{ fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.02em', color: isDark ? '#F8FAFC' : '#0F172A', margin: 0 }}>
              {t('fast.title')}
            </h2>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.98rem', marginTop: '0.35rem', margin: 0 }}>
              {t('fast.subtitle')}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ background: 'rgba(244, 63, 94, 0.18)', border: '1px solid rgba(244, 63, 94, 0.4)', padding: '0.75rem 1.4rem', borderRadius: '0.85rem', fontWeight: 800, color: '#FB7185', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <PhoneCall size={18} />
              <span>{t('fast.emergencyIndia')}</span>
            </div>
            <div style={{ background: 'rgba(244, 63, 94, 0.18)', border: '1px solid rgba(244, 63, 94, 0.4)', padding: '0.75rem 1.4rem', borderRadius: '0.85rem', fontWeight: 800, color: '#FB7185', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <PhoneCall size={18} />
              <span>{t('fast.emergencyUS')}</span>
            </div>
          </div>
        </div>

        {/* 4 FAST Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
          <div style={{ background: isDark ? 'rgba(15, 23, 42, 0.85)' : '#FFFFFF', padding: '1.6rem', borderRadius: '1rem', border: '1px solid rgba(148, 163, 184, 0.18)' }}>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#FB7185', fontFamily: 'var(--font-heading)' }}>F</div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0.4rem 0' }}>{t('fast.fTitle')}</h4>
            <p style={{ fontSize: '0.88rem', color: isDark ? '#94A3B8' : '#64748B', lineHeight: 1.5, margin: 0 }}>
              {t('fast.fDesc')}
            </p>
          </div>

          <div style={{ background: isDark ? 'rgba(15, 23, 42, 0.85)' : '#FFFFFF', padding: '1.6rem', borderRadius: '1rem', border: '1px solid rgba(148, 163, 184, 0.18)' }}>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#FB7185', fontFamily: 'var(--font-heading)' }}>A</div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0.4rem 0' }}>{t('fast.aTitle')}</h4>
            <p style={{ fontSize: '0.88rem', color: isDark ? '#94A3B8' : '#64748B', lineHeight: 1.5, margin: 0 }}>
              {t('fast.aDesc')}
            </p>
          </div>

          <div style={{ background: isDark ? 'rgba(15, 23, 42, 0.85)' : '#FFFFFF', padding: '1.6rem', borderRadius: '1rem', border: '1px solid rgba(148, 163, 184, 0.18)' }}>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#FB7185', fontFamily: 'var(--font-heading)' }}>S</div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0.4rem 0' }}>{t('fast.sTitle')}</h4>
            <p style={{ fontSize: '0.88rem', color: isDark ? '#94A3B8' : '#64748B', lineHeight: 1.5, margin: 0 }}>
              {t('fast.sDesc')}
            </p>
          </div>

          <div style={{ background: isDark ? 'rgba(15, 23, 42, 0.85)' : '#FFFFFF', padding: '1.6rem', borderRadius: '1rem', border: '1px solid rgba(148, 163, 184, 0.18)' }}>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#FB7185', fontFamily: 'var(--font-heading)' }}>T</div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0.4rem 0' }}>{t('fast.tTitle')}</h4>
            <p style={{ fontSize: '0.88rem', color: isDark ? '#94A3B8' : '#64748B', lineHeight: 1.5, margin: 0 }}>
              {t('fast.tDesc')}
            </p>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 9. ETHICS & TRANSPARENCY SECTION (NO FAKE TESTIMONIALS)  */}
      {/* ======================================================== */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '3rem',
          alignItems: 'center'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <Badge variant="cyan">{t('ethics.tag')}</Badge>
          <h2 style={{ fontSize: '2.3rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
            {t('ethics.title')}
          </h2>
          <p style={{ color: isDark ? '#94A3B8' : '#475569', fontSize: '1.02rem', lineHeight: 1.65 }}>
            {t('ethics.desc')}
          </p>
          <div
            style={{
              background: isDark ? 'rgba(30, 41, 59, 0.65)' : '#FFFFFF',
              padding: '1.5rem',
              borderRadius: '1rem',
              border: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.25)'}`
            }}
          >
            <div style={{ fontWeight: 700, color: '#38BDF8', fontSize: '0.96rem', marginBottom: '0.45rem' }}>
              Academic & Clinical Transparency Mission
            </div>
            <div style={{ fontSize: '0.9rem', color: isDark ? '#CBD5E1' : '#64748B', lineHeight: 1.55, fontStyle: 'italic' }}>
              "{t('ethics.quote')}"
            </div>
          </div>
        </div>

        <div style={{ position: 'relative', borderRadius: '1.5rem', overflow: 'hidden', boxShadow: 'var(--shadow-lg)' }}>
          <img
            src="/images/clinic.jpg"
            alt="Clinical laboratory diagnostic setting"
            loading="lazy"
            style={{ width: '100%', height: '400px', objectFit: 'cover' }}
          />
        </div>
      </section>

      {/* ======================================================== */}
      {/* 10. FAQ ACCORDION                                        */}
      {/* ======================================================== */}
      <section id="faq" style={{ maxWidth: '840px', margin: '0 auto', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <Badge variant="amber" style={{ marginBottom: '0.75rem' }}>
            {t('faq.tag')}
          </Badge>
          <h2 style={{ fontSize: '2.3rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            {t('faq.title')}
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {faqs.map((faq, index) => {
            const isOpen = openFaq === index;
            return (
              <Card
                key={index}
                style={{
                  padding: 0,
                  border: `1px solid ${isOpen ? 'rgba(56, 189, 248, 0.45)' : 'var(--border-subtle)'}`,
                  overflow: 'hidden'
                }}
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(index)}
                  style={{
                    width: '100%',
                    padding: '1.35rem 1.6rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-primary)',
                    fontSize: '1.02rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={18}
                    color="#38BDF8"
                    style={{
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.25s ease',
                      flexShrink: 0,
                      marginLeft: '1rem'
                    }}
                  />
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <div
                        style={{
                          padding: '0 1.6rem 1.35rem',
                          color: isDark ? '#94A3B8' : '#64748B',
                          fontSize: '0.94rem',
                          lineHeight: 1.65,
                          borderTop: '1px solid var(--border-subtle)',
                          paddingTop: '1rem'
                        }}
                      >
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 11. FINAL CTA BANNER                                     */}
      {/* ======================================================== */}
      <section
        className="glass-panel border-gradient"
        style={{
          padding: '3.5rem 2rem',
          borderRadius: '1.75rem',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1.25rem',
          background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.12) 0%, rgba(99, 102, 241, 0.15) 100%)',
          boxShadow: 'var(--shadow-glow-cyan)'
        }}
      >
        <h2 style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)', fontWeight: 800, letterSpacing: '-0.02em', margin: 0 }}>
          {t('cta.title')}
        </h2>
        <p style={{ color: isDark ? '#CBD5E1' : '#475569', fontSize: '1.1rem', maxWidth: '580px', margin: 0, lineHeight: 1.6 }}>
          {t('cta.subtitle')}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center', marginTop: '0.5rem' }}>
          <Link to="/patient/register">
            <Button variant="primary" size="lg" icon={Activity} iconRight={ArrowRight}>
              {t('cta.patientBtn')}
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
