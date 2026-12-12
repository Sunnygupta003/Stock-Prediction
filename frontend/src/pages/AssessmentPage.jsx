import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { assessmentAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import {
  User,
  HeartPulse,
  Activity,
  Calculator,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Briefcase,
  Home,
  Cigarette,
  ShieldCheck,
  Edit3
} from 'lucide-react';

export default function AssessmentPage() {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const { addToast } = useToast();

  const [step, setStep] = useState(1);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisStatus, setAnalysisStatus] = useState('Evaluating biomarkers...');

  // 10 Features Form State
  const [formData, setFormData] = useState({
    gender: 'Male',
    age: 58,
    hypertension: 0,
    heart_disease: 0,
    ever_married: 'Yes',
    work_type: 'Private',
    residence_type: 'Urban',
    avg_glucose_level: 110.5,
    bmi: 27.8,
    smoking_status: 'never smoked',
    model: '',
    notes: ''
  });

  // BMI Calculator Modal
  const [showBmiModal, setShowBmiModal] = useState(false);
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(78);

  const calculateAndApplyBmi = () => {
    if (heightCm > 0 && weightKg > 0) {
      const hM = heightCm / 100;
      const calcBmi = (weightKg / (hM * hM)).toFixed(1);
      setFormData((prev) => ({ ...prev, bmi: parseFloat(calcBmi) }));
      setShowBmiModal(false);
      addToast({ title: 'BMI Calculated', message: `BMI set to ${calcBmi} kg/m²`, type: 'info' });
    }
  };

  const getBmiCategory = (bmi) => {
    if (bmi < 18.5) return { label: 'Underweight', color: '#38BDF8' };
    if (bmi < 25) return { label: 'Normal Weight', color: '#34D399' };
    if (bmi < 30) return { label: 'Overweight', color: '#F59E0B' };
    return { label: 'Obese', color: '#FB7185' };
  };

  const getGlucoseCategory = (glu) => {
    if (glu < 100) return { label: 'Normal Fasting (<100)', color: '#34D399' };
    if (glu < 126) return { label: 'Elevated / Impaired (100-125)', color: '#F59E0B' };
    return { label: 'Diabetic Range (≥126)', color: '#FB7185' };
  };

  const bmiCat = getBmiCategory(formData.bmi);
  const gluCat = getGlucoseCategory(formData.avg_glucose_level);

  // Submit Handler
  const handleFinalSubmit = async () => {
    setAnalyzing(true);
    setAnalysisProgress(20);
    setAnalysisStatus('Normalizing demographic & biometric indicators...');

    try {
      setTimeout(() => {
        setAnalysisProgress(55);
        setAnalysisStatus('Running ML stroke risk inference...');
      }, 700);

      setTimeout(() => {
        setAnalysisProgress(85);
        setAnalysisStatus('Computing SHAP additive feature attributions...');
      }, 1400);

      const payload = {
        gender: formData.gender,
        age: formData.age,
        hypertension: formData.hypertension,
        heart_disease: formData.heart_disease,
        ever_married: formData.ever_married,
        work_type: formData.work_type,
        Residence_type: formData.residence_type,
        avg_glucose_level: formData.avg_glucose_level,
        bmi: formData.bmi,
        smoking_status: formData.smoking_status,
        notes: formData.notes
      };
      if (formData.model) {
        payload.model = formData.model;
      }

      const res = await assessmentAPI.submit(payload);

      setTimeout(() => {
        setAnalysisProgress(100);
        setAnalysisStatus('Prediction complete! Loading clinical report...');
        if (res.data?.success && res.data?.data?.assessment?.id) {
          navigate(`/assessment/${res.data.data.assessment.id}`);
        } else {
          navigate('/dashboard');
        }
      }, 2100);
    } catch (err) {
      setAnalyzing(false);
      addToast({
        title: 'Submission Error',
        message: err.response?.data?.message || 'Could not complete analysis. Ensure backend and ML services are running.',
        type: 'error'
      });
    }
  };

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto', width: '100%' }}>
      {/* Stepper Header */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
          <div>
            <span className="badge badge-cyan" style={{ marginBottom: '0.4rem' }}>Assessment Wizard</span>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Clinical Stroke Risk Screening</h1>
          </div>
          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#38BDF8' }}>
            Step {step} of 4
          </div>
        </div>

        {/* Progress Bar */}
        <div style={{ height: '6px', background: 'rgba(148, 163, 184, 0.2)', borderRadius: '3px', overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${(step / 4) * 100}%`,
              background: 'linear-gradient(90deg, #0EA5E9, #6366F1)',
              transition: 'width 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          />
        </div>

        {/* Step Titles */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', marginTop: '0.65rem', fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>
          <span style={{ color: step >= 1 ? '#38BDF8' : 'inherit' }}>1. Demographics</span>
          <span style={{ color: step >= 2 ? '#38BDF8' : 'inherit' }}>2. Biomarkers</span>
          <span style={{ color: step >= 3 ? '#38BDF8' : 'inherit' }}>3. Composition</span>
          <span style={{ color: step >= 4 ? '#38BDF8' : 'inherit', textAlign: 'right' }}>4. Review & AI</span>
        </div>
      </div>

      {/* Main Wizard Form Card */}
      <div className="glass-panel" style={{ padding: '2.5rem', borderRadius: '1.5rem', minHeight: '480px', position: 'relative' }}>
        {/* STEP 1: DEMOGRAPHICS */}
        {step === 1 && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.4rem' }}>
              Demographic & Social Profile
            </h2>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
              Baseline characteristics evaluated by the model.
            </p>

            {/* Gender Selectors */}
            <div className="form-group">
              <label className="form-label">Biological Gender</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                {['Male', 'Female', 'Other'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setFormData({ ...formData, gender: g })}
                    style={{
                      padding: '1rem',
                      borderRadius: '0.85rem',
                      border: formData.gender === g ? '2px solid #38BDF8' : `1px solid ${isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'}`,
                      background: formData.gender === g ? 'rgba(14, 165, 233, 0.15)' : isDark ? 'rgba(15, 23, 42, 0.6)' : '#FFF',
                      color: formData.gender === g ? '#38BDF8' : isDark ? '#F8FAFC' : '#0F172A',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Age Live Slider */}
            <div className="form-group" style={{ margin: '1.75rem 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <label className="form-label" style={{ margin: 0 }}>Age (Years)</label>
                <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#38BDF8', fontFamily: 'var(--font-heading)' }}>
                  {formData.age} yrs
                </span>
              </div>
              <input
                type="range"
                min="18"
                max="90"
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: '#0EA5E9', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748B', marginTop: '0.25rem' }}>
                <span>18 years</span>
                <span>55 years</span>
                <span>90 years</span>
              </div>
            </div>

            {/* Work Type Cards */}
            <div className="form-group" style={{ marginBottom: '1.75rem' }}>
              <label className="form-label">Occupational Environment</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
                {[
                  { key: 'Private', label: 'Private Sector' },
                  { key: 'Self-employed', label: 'Self-Employed' },
                  { key: 'Govt_job', label: 'Government' },
                  { key: 'Never_worked', label: 'Never Worked' }
                ].map((w) => (
                  <button
                    key={w.key}
                    type="button"
                    onClick={() => setFormData({ ...formData, work_type: w.key })}
                    style={{
                      padding: '0.85rem 0.65rem',
                      borderRadius: '0.75rem',
                      border: formData.work_type === w.key ? '2px solid #38BDF8' : `1px solid ${isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'}`,
                      background: formData.work_type === w.key ? 'rgba(14, 165, 233, 0.15)' : isDark ? 'rgba(15, 23, 42, 0.6)' : '#FFF',
                      color: formData.work_type === w.key ? '#38BDF8' : isDark ? '#CBD5E1' : '#334155',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'center'
                    }}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Residence & Marriage */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <div className="form-group">
                <label className="form-label">Residence Setting</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  {['Urban', 'Rural'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setFormData({ ...formData, residence_type: r })}
                      style={{
                        padding: '0.75rem',
                        borderRadius: '0.65rem',
                        border: formData.residence_type === r ? '2px solid #38BDF8' : `1px solid ${isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'}`,
                        background: formData.residence_type === r ? 'rgba(14, 165, 233, 0.15)' : isDark ? 'rgba(15, 23, 42, 0.6)' : '#FFF',
                        color: formData.residence_type === r ? '#38BDF8' : isDark ? '#CBD5E1' : '#334155',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Ever Married</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  {['Yes', 'No'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setFormData({ ...formData, ever_married: m })}
                      style={{
                        padding: '0.75rem',
                        borderRadius: '0.65rem',
                        border: formData.ever_married === m ? '2px solid #38BDF8' : `1px solid ${isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'}`,
                        background: formData.ever_married === m ? 'rgba(14, 165, 233, 0.15)' : isDark ? 'rgba(15, 23, 42, 0.6)' : '#FFF',
                        color: formData.ever_married === m ? '#38BDF8' : isDark ? '#CBD5E1' : '#334155',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 2: BIOMARKERS */}
        {step === 2 && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.4rem' }}>
              Cardiovascular & Blood Biomarkers
            </h2>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
              Clinical risk factors that directly accelerate cerebrovascular stiffening.
            </p>

            {/* Hypertension & Heart Disease Toggles */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '2rem' }}>
              {/* Hypertension */}
              <div
                onClick={() => setFormData({ ...formData, hypertension: formData.hypertension === 1 ? 0 : 1 })}
                style={{
                  padding: '1.25rem',
                  borderRadius: '1rem',
                  border: formData.hypertension === 1 ? '2px solid #FB7185' : `1px solid ${isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'}`,
                  background: formData.hypertension === 1 ? 'rgba(244, 63, 94, 0.12)' : isDark ? 'rgba(15, 23, 42, 0.6)' : '#FFF',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 700, fontSize: '1rem', color: formData.hypertension === 1 ? '#FB7185' : 'inherit' }}>
                    Hypertension
                  </span>
                  <span className={`badge ${formData.hypertension === 1 ? 'badge-rose' : 'badge-cyan'}`}>
                    {formData.hypertension === 1 ? 'Diagnosed' : 'Normal BP'}
                  </span>
                </div>
                <p style={{ fontSize: '0.8rem', color: isDark ? '#94A3B8' : '#64748B', lineHeight: 1.4 }}>
                  Chronic resting blood pressure exceeding 130/80 mmHg or active antihypertensive medication.
                </p>
              </div>

              {/* Heart Disease */}
              <div
                onClick={() => setFormData({ ...formData, heart_disease: formData.heart_disease === 1 ? 0 : 1 })}
                style={{
                  padding: '1.25rem',
                  borderRadius: '1rem',
                  border: formData.heart_disease === 1 ? '2px solid #FB7185' : `1px solid ${isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'}`,
                  background: formData.heart_disease === 1 ? 'rgba(244, 63, 94, 0.12)' : isDark ? 'rgba(15, 23, 42, 0.6)' : '#FFF',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 700, fontSize: '1rem', color: formData.heart_disease === 1 ? '#FB7185' : 'inherit' }}>
                    Heart Disease
                  </span>
                  <span className={`badge ${formData.heart_disease === 1 ? 'badge-rose' : 'badge-cyan'}`}>
                    {formData.heart_disease === 1 ? 'Present' : 'None'}
                  </span>
                </div>
                <p style={{ fontSize: '0.8rem', color: isDark ? '#94A3B8' : '#64748B', lineHeight: 1.4 }}>
                  History of coronary artery disease, myocardial infarction, or diagnosed cardiac arrhythmia.
                </p>
              </div>
            </div>

            {/* Fasting Blood Glucose Slider */}
            <div className="form-group" style={{ margin: '2rem 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <div>
                  <label className="form-label" style={{ margin: 0 }}>Average Blood Glucose Level</label>
                  <span style={{ fontSize: '0.78rem', color: gluCat.color, fontWeight: 700 }}>
                    {gluCat.label}
                  </span>
                </div>
                <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#38BDF8', fontFamily: 'var(--font-heading)' }}>
                  {formData.avg_glucose_level} mg/dL
                </span>
              </div>
              <input
                type="range"
                min="50"
                max="300"
                step="0.5"
                value={formData.avg_glucose_level}
                onChange={(e) => setFormData({ ...formData, avg_glucose_level: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: '#0EA5E9', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748B', marginTop: '0.25rem' }}>
                <span>50 (Hypoglycemic)</span>
                <span>100 (Optimal)</span>
                <span>200+ (Severe Hyperglycemia)</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 3: BODY COMPOSITION & HABITS */}
        {step === 3 && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.4rem' }}>
              Body Composition & Lifestyle
            </h2>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
              BMI and tobacco exposure indicators.
            </p>

            {/* BMI Slider + Calculator Button */}
            <div className="form-group" style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <div>
                  <label className="form-label" style={{ margin: 0 }}>Body Mass Index (BMI)</label>
                  <span style={{ fontSize: '0.78rem', color: bmiCat.color, fontWeight: 700 }}>
                    {bmiCat.label}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <button
                    type="button"
                    onClick={() => setShowBmiModal(true)}
                    className="btn btn-outline"
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                  >
                    <Calculator size={14} />
                    <span>Calculate from Height/Weight</span>
                  </button>
                  <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#38BDF8', fontFamily: 'var(--font-heading)' }}>
                    {formData.bmi}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min="12"
                max="60"
                step="0.1"
                value={formData.bmi}
                onChange={(e) => setFormData({ ...formData, bmi: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: '#0EA5E9', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748B', marginTop: '0.25rem' }}>
                <span>18.5 (Normal start)</span>
                <span>25.0 (Overweight)</span>
                <span>30.0+ (Obese)</span>
              </div>
            </div>

            {/* Smoking Status Cards */}
            <div className="form-group">
              <label className="form-label">Tobacco Smoking History</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.85rem' }}>
                {[
                  { key: 'never smoked', label: 'Never Smoked' },
                  { key: 'formerly smoked', label: 'Formerly Smoked' },
                  { key: 'smokes', label: 'Currently Smokes' },
                  { key: 'Unknown', label: 'Unknown / Not Reported' }
                ].map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setFormData({ ...formData, smoking_status: s.key })}
                    style={{
                      padding: '1rem',
                      borderRadius: '0.85rem',
                      border: formData.smoking_status === s.key ? '2px solid #38BDF8' : `1px solid ${isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'}`,
                      background: formData.smoking_status === s.key ? 'rgba(14, 165, 233, 0.15)' : isDark ? 'rgba(15, 23, 42, 0.6)' : '#FFF',
                      color: formData.smoking_status === s.key ? '#38BDF8' : isDark ? '#CBD5E1' : '#334155',
                      fontSize: '0.88rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'center'
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 4: REVIEW & CONFIRMATION */}
        {step === 4 && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.4rem' }}>
              Review Clinical Parameters
            </h2>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
              Confirm your inputs before submitting for pure-NumPy inference and SHAP attribution.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              {/* Demographics Summary */}
              <div style={{ background: isDark ? 'rgba(30, 41, 59, 0.6)' : '#F8FAFC', padding: '1.25rem', borderRadius: '0.85rem', border: '1px solid rgba(148, 163, 184, 0.15)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#38BDF8', textTransform: 'uppercase' }}>Demographics</span>
                  <button type="button" onClick={() => setStep(1)} style={{ background: 'none', border: 'none', color: '#38BDF8', cursor: 'pointer' }}><Edit3 size={14} /></button>
                </div>
                <div style={{ fontSize: '0.88rem', lineHeight: 1.6 }}>
                  <div><strong>Age:</strong> {formData.age} yrs • {formData.gender}</div>
                  <div><strong>Work:</strong> {formData.work_type}</div>
                  <div><strong>Residence:</strong> {formData.residence_type}</div>
                </div>
              </div>

              {/* Biomarkers Summary */}
              <div style={{ background: isDark ? 'rgba(30, 41, 59, 0.6)' : '#F8FAFC', padding: '1.25rem', borderRadius: '0.85rem', border: '1px solid rgba(148, 163, 184, 0.15)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#818CF8', textTransform: 'uppercase' }}>Biomarkers</span>
                  <button type="button" onClick={() => setStep(2)} style={{ background: 'none', border: 'none', color: '#818CF8', cursor: 'pointer' }}><Edit3 size={14} /></button>
                </div>
                <div style={{ fontSize: '0.88rem', lineHeight: 1.6 }}>
                  <div><strong>Hypertension:</strong> {formData.hypertension === 1 ? 'Yes' : 'No'}</div>
                  <div><strong>Heart Disease:</strong> {formData.heart_disease === 1 ? 'Yes' : 'No'}</div>
                  <div><strong>Glucose:</strong> {formData.avg_glucose_level} mg/dL</div>
                </div>
              </div>

              {/* Habits Summary */}
              <div style={{ background: isDark ? 'rgba(30, 41, 59, 0.6)' : '#F8FAFC', padding: '1.25rem', borderRadius: '0.85rem', border: '1px solid rgba(148, 163, 184, 0.15)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#34D399', textTransform: 'uppercase' }}>Habits</span>
                  <button type="button" onClick={() => setStep(3)} style={{ background: 'none', border: 'none', color: '#34D399', cursor: 'pointer' }}><Edit3 size={14} /></button>
                </div>
                <div style={{ fontSize: '0.88rem', lineHeight: 1.6 }}>
                  <div><strong>BMI:</strong> {formData.bmi} ({bmiCat.label})</div>
                  <div><strong>Smoking:</strong> {formData.smoking_status}</div>
                </div>
              </div>
            </div>

            {/* Optional Clinical Notes */}
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label">
                <span>Personal Clinical Notes (Optional)</span>
                <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Saved with assessment record</span>
              </label>
              <textarea
                className="form-input"
                rows="2"
                placeholder="e.g. Started DASH diet 2 weeks ago; fasting morning blood glucose check."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>
          </motion.div>
        )}

        {/* Navigation Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2.5rem', paddingTop: '1.5rem', borderTop: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.22)'}` }}>
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="btn btn-secondary"
            >
              <ArrowLeft size={16} />
              <span>Back</span>
            </button>
          ) : <div />}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="btn btn-primary"
            >
              <span>Next Step</span>
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinalSubmit}
              className="btn btn-primary"
              style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}
            >
              <Sparkles size={18} />
              <span>Analyze with AI</span>
            </button>
          )}
        </div>
      </div>

      {/* MODAL: BMI CALCULATOR */}
      {showBmiModal && (
        <div className="modal-overlay" onClick={() => setShowBmiModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
              <Calculator size={22} color="#38BDF8" />
              <h3 style={{ fontSize: '1.3rem', fontWeight: 700 }}>Interactive BMI Calculator</h3>
            </div>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
              Input height in centimeters and weight in kilograms to calculate body mass index.
            </p>

            <div className="form-group">
              <label className="form-label">Height: {heightCm} cm</label>
              <input
                type="range"
                min="120"
                max="220"
                value={heightCm}
                onChange={(e) => setHeightCm(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: '#0EA5E9' }}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.75rem' }}>
              <label className="form-label">Weight: {weightKg} kg</label>
              <input
                type="range"
                min="35"
                max="160"
                value={weightKg}
                onChange={(e) => setWeightKg(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: '#0EA5E9' }}
              />
            </div>

            <div style={{ background: isDark ? 'rgba(14, 165, 233, 0.1)' : 'rgba(14, 165, 233, 0.08)', padding: '1rem', borderRadius: '0.75rem', textAlign: 'center', marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.8rem', color: '#94A3B8', textTransform: 'uppercase', fontWeight: 600 }}>Calculated BMI</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#38BDF8', fontFamily: 'var(--font-heading)' }}>
                {(weightKg / ((heightCm / 100) * (heightCm / 100))).toFixed(1)}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="button" onClick={() => setShowBmiModal(false)} className="btn btn-secondary" style={{ flex: 1 }}>
                Cancel
              </button>
              <button type="button" onClick={calculateAndApplyBmi} className="btn btn-primary" style={{ flex: 1 }}>
                Apply to Assessment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ANALYZING WITH AI FULLSCREEN MODAL OVERLAY */}
      {analyzing && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(6, 9, 17, 0.88)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            textAlign: 'center'
          }}
        >
          <div
            style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(14, 165, 233, 0.3) 0%, rgba(99, 102, 241, 0.1) 70%)',
              border: '2px solid rgba(56, 189, 248, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 35px rgba(56, 189, 248, 0.4)',
              marginBottom: '1.5rem',
              animation: 'pulse-dot 2s infinite'
            }}
          >
            <Sparkles size={36} color="#38BDF8" />
          </div>

          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '0.5rem', color: '#F8FAFC' }}>
            Analyzing with AI...
          </h2>
          <p style={{ color: '#94A3B8', fontSize: '0.95rem', maxWidth: '420px', lineHeight: 1.5, marginBottom: '2rem' }}>
            {analysisStatus}
          </p>

          <div style={{ width: '320px', height: '8px', background: 'rgba(148, 163, 184, 0.2)', borderRadius: '4px', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${analysisProgress}%`,
                background: 'linear-gradient(90deg, #38BDF8, #818CF8, #34D399)',
                transition: 'width 0.4s ease'
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
