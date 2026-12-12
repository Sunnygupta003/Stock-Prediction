import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { assessmentAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import RiskBadge from '../components/RiskBadge';
import SHAPChart from '../components/SHAPChart';
import ModelPerformanceCard from '../components/ModelPerformanceCard';
import {
  Activity,
  Printer,
  Download,
  Share2,
  RefreshCw,
  AlertTriangle,
  HeartPulse,
  Sparkles,
  Stethoscope,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  Droplet,
  Weight,
  Cigarette,
  Salad,
  Footprints,
  Calendar,
  Lock,
  ExternalLink
} from 'lucide-react';

export default function ResultPage() {
  const { id } = useParams();
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const reportRef = useRef(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const res = await assessmentAPI.getById(id);
        if (res.data?.success && res.data?.data) {
          setData(res.data.data);
        } else {
          throw new Error('Assessment data not found');
        }
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Could not load prediction result');
      } finally {
        setLoading(false);
      }
    };

    fetchResult();
  }, [id]);

  // PDF Generation with html2canvas and jsPDF
  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;
    setDownloadingPdf(true);
    addToast({ title: 'Generating PDF', message: 'Preparing high-resolution clinical report...', type: 'info' });

    try {
      const element = reportRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: isDark ? '#060911' : '#FFFFFF',
        logging: false
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`NeuroGuard_Report_${id.slice(0, 8)}.pdf`);
      addToast({ title: 'Download Complete', message: 'PDF report saved successfully.', type: 'success' });
    } catch (err) {
      console.error('PDF generation error:', err);
      addToast({ title: 'PDF Error', message: 'Could not export PDF. You can also use the Print button.', type: 'error' });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'NeuroGuard Stroke Risk Screening Result',
        text: 'Review my explainable stroke risk assessment on NeuroGuard.',
        url: window.location.href
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      addToast({ title: 'Link Copied', message: 'Report URL copied to clipboard.', type: 'info' });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '6rem 1rem' }}>
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'rgba(14, 165, 233, 0.15)',
            border: '2px solid #38BDF8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem',
            animation: 'pulse-dot 2s infinite'
          }}
        >
          <Sparkles size={28} color="#38BDF8" />
        </div>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Synthesizing Prediction & SHAP Decomposition...</h2>
        <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.9rem', marginTop: '0.4rem' }}>
          Calibrating logistic decision boundaries and clinical attributions.
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="glass-panel" style={{ maxWidth: '540px', margin: '4rem auto', padding: '2rem', textAlign: 'center', border: '1px solid rgba(244, 63, 94, 0.3)' }}>
        <AlertTriangle size={36} color="#FB7185" style={{ margin: '0 auto 1rem' }} />
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>Unable to Load Result</h3>
        <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.9rem', marginBottom: '1.5rem' }}>{error}</p>
        <Link to="/assessment" className="btn btn-primary">Start New Assessment</Link>
      </div>
    );
  }

  const { assessment, prediction } = data;
  const probVal = Number(prediction.probability) || 0;
  const probPercent = (probVal * 100).toFixed(1);

  // Risk Gauge styling
  let gaugeColor = '#34D399';
  if (probVal >= 0.5) gaugeColor = '#FB7185';
  else if (probVal >= 0.2) gaugeColor = '#F59E0B';

  // Semicircle stroke parameters
  const radius = 90;
  const circumference = Math.PI * radius; // Half-circle perimeter
  const strokeDashoffset = circumference - (probVal * circumference);

  // Dynamic clinical recommendations with icons
  const recommendations = [];
  if (assessment.avg_glucose_level >= 140) {
    recommendations.push({
      icon: <Droplet size={20} color="#FB7185" />,
      priority: 'High Priority',
      title: 'Glycemic Evaluation & HbA1c Test',
      desc: `Your blood glucose is ${assessment.avg_glucose_level} mg/dL. Chronic hyperglycemia accelerates vascular stiffening. Consider a formal HbA1c evaluation.`
    });
  }
  if (assessment.hypertension === 1) {
    recommendations.push({
      icon: <HeartPulse size={20} color="#FB7185" />,
      priority: 'High Priority',
      title: 'Blood Pressure Target < 130/80 mmHg',
      desc: 'Active hypertension detected. Regular home cuff monitoring and medical treatment adherence significantly reduce cerebrovascular shear stress.'
    });
  }
  if (assessment.smoking_status === 'smokes' || assessment.smoking_status === 'formerly smoked') {
    recommendations.push({
      icon: <Cigarette size={20} color="#F59E0B" />,
      priority: 'Medium Priority',
      title: 'Vascular Protection & Tobacco Cessation',
      desc: 'Nicotine causes vasoconstriction and accelerates platelet aggregation. Structured cessation coaching decreases recurrent stroke hazard by up to 50%.'
    });
  }
  if (assessment.bmi >= 30) {
    recommendations.push({
      icon: <Weight size={20} color="#F59E0B" />,
      priority: 'Medium Priority',
      title: 'Aerobic Exercise & Weight Optimization',
      desc: `Current BMI is ${assessment.bmi}. Aim for 150 minutes of moderate aerobic exercise (brisk walking, swimming) per week to support endothelial flexibility.`
    });
  }
  recommendations.push({
    icon: <Salad size={20} color="#34D399" />,
    priority: 'Lifestyle',
    title: 'Mediterranean-Style Cardiovascular Diet',
    desc: 'Prioritize omega-3 rich fish, leafy greens, walnuts, and extra virgin olive oil while minimizing sodium (<2,300 mg/day) and refined sugars.'
  });
  recommendations.push({
    icon: <Stethoscope size={20} color="#38BDF8" />,
    priority: 'Summary',
    title: 'Save Report for Your Records',
    desc: 'Download or print this explainable report for your personal health records and routine wellness check-ups.'
  });

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Top Action Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <Link
          to="/dashboard"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#38BDF8', fontSize: '0.88rem', fontWeight: 600 }}
        >
          <ChevronRight size={16} style={{ transform: 'rotate(180deg)' }} />
          <span>Back to Dashboard</span>
        </Link>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="btn btn-primary"
            style={{ padding: '0.55rem 1.15rem', fontSize: '0.85rem' }}
          >
            <Download size={15} />
            <span>{downloadingPdf ? 'Exporting PDF...' : 'Download PDF Report'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="btn btn-secondary"
            style={{ padding: '0.55rem 1rem', fontSize: '0.85rem' }}
          >
            <Printer size={15} />
            <span>Print</span>
          </button>

          <button
            onClick={handleShare}
            className="btn btn-outline"
            style={{ padding: '0.55rem 1rem', fontSize: '0.85rem' }}
          >
            <Share2 size={15} />
            <span>Share</span>
          </button>

          <Link
            to="/assessment"
            className="btn btn-ghost"
            style={{ padding: '0.55rem 1rem', fontSize: '0.85rem', color: isDark ? '#E2E8F0' : '#334155' }}
          >
            <RefreshCw size={15} />
            <span>Retake</span>
          </Link>
        </div>
      </div>

      {/* Main Printable / Downloadable Report Container */}
      <div ref={reportRef} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {/* 1. GAUGE & HERO RESULT CARD */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel border-gradient"
          style={{
            padding: '2.5rem 2rem',
            borderRadius: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            background: isDark
              ? 'linear-gradient(180deg, rgba(15, 23, 42, 0.8) 0%, rgba(6, 9, 17, 0.95) 100%)'
              : 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)'
          }}
        >
          {/* Header Metadata */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <span className="badge badge-cyan">Assessment #{id.slice(0, 8).toUpperCase()}</span>
            <span style={{ fontSize: '0.82rem', color: isDark ? '#94A3B8' : '#64748B' }}>
              Recorded on {new Date(assessment.created_at || Date.now()).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
            <span className="badge badge-emerald">Model {prediction.model_version || 'v1'}</span>
          </div>

          {/* Semicircular Gauge SVG */}
          <div style={{ position: 'relative', width: '240px', height: '140px', margin: '0 auto' }}>
            <svg width="240" height="135" viewBox="0 0 240 135" style={{ overflow: 'visible' }}>
              {/* Background Arc */}
              <path
                d="M 30,120 A 90,90 0 0,1 210,120"
                fill="none"
                stroke={isDark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(148, 163, 184, 0.3)'}
                strokeWidth="16"
                strokeLinecap="round"
              />
              {/* Animated Progress Arc */}
              <path
                d="M 30,120 A 90,90 0 0,1 210,120"
                fill="none"
                stroke={gaugeColor}
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{
                  transition: 'stroke-dashoffset 1.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  filter: `drop-shadow(0 0 10px ${gaugeColor}66)`
                }}
              />
            </svg>

            {/* Centered Readout */}
            <div
              style={{
                position: 'absolute',
                bottom: '0',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center'
              }}
            >
              <span style={{ fontSize: '2.5rem', fontWeight: 900, fontFamily: 'var(--font-heading)', color: gaugeColor, lineHeight: 1 }}>
                {probPercent}%
              </span>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Probability
              </span>
            </div>
          </div>

          {/* Category Badge & Title */}
          <div style={{ marginTop: '1.25rem', marginBottom: '0.75rem' }}>
            <RiskBadge category={prediction.risk_category} />
          </div>

          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
            Estimated Screening Risk Score
          </h2>

          {/* IMPORTANT Educational Note */}
          <div
            style={{
              background: isDark ? 'rgba(30, 41, 59, 0.5)' : '#F1F5F9',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderRadius: '0.85rem',
              padding: '0.85rem 1.25rem',
              maxWidth: '620px',
              margin: '0.5rem auto 0',
              fontSize: '0.84rem',
              color: isDark ? '#CBD5E1' : '#475569',
              lineHeight: 1.55
            }}
          >
            <strong>Note:</strong> This score represents an educational statistical estimate generated by machine learning from clinical benchmark cohorts. It is <strong>not a medical diagnosis</strong>. Please keep this report for your records and seek qualified medical evaluation if needed.
          </div>
        </motion.div>

        {/* 2. CLINICAL INDICATORS BREAKDOWN */}
        <div className="glass-panel" style={{ padding: '2rem', borderRadius: '1.25rem' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1.25rem' }}>
            Patient Clinical Baseline Parameters
          </h3>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem'
            }}
          >
            <div style={{ background: isDark ? 'rgba(30, 41, 59, 0.4)' : '#F8FAFC', padding: '0.85rem 1rem', borderRadius: '0.75rem', border: '1px solid rgba(148, 163, 184, 0.12)' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 600 }}>Age & Gender</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '2px' }}>{assessment.age} yrs • {assessment.gender}</div>
            </div>

            <div style={{ background: isDark ? 'rgba(30, 41, 59, 0.4)' : '#F8FAFC', padding: '0.85rem 1rem', borderRadius: '0.75rem', border: '1px solid rgba(148, 163, 184, 0.12)' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 600 }}>Average Glucose</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '2px', color: assessment.avg_glucose_level >= 140 ? '#FB7185' : 'inherit' }}>
                {assessment.avg_glucose_level} mg/dL
              </div>
            </div>

            <div style={{ background: isDark ? 'rgba(30, 41, 59, 0.4)' : '#F8FAFC', padding: '0.85rem 1rem', borderRadius: '0.75rem', border: '1px solid rgba(148, 163, 184, 0.12)' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 600 }}>Hypertension</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '2px', color: assessment.hypertension === 1 ? '#FB7185' : '#34D399' }}>
                {assessment.hypertension === 1 ? 'Positive' : 'None'}
              </div>
            </div>

            <div style={{ background: isDark ? 'rgba(30, 41, 59, 0.4)' : '#F8FAFC', padding: '0.85rem 1rem', borderRadius: '0.75rem', border: '1px solid rgba(148, 163, 184, 0.12)' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 600 }}>Heart Disease</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '2px', color: assessment.heart_disease === 1 ? '#FB7185' : '#34D399' }}>
                {assessment.heart_disease === 1 ? 'Positive' : 'None'}
              </div>
            </div>

            <div style={{ background: isDark ? 'rgba(30, 41, 59, 0.4)' : '#F8FAFC', padding: '0.85rem 1rem', borderRadius: '0.75rem', border: '1px solid rgba(148, 163, 184, 0.12)' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 600 }}>Body Mass Index</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '2px' }}>{assessment.bmi} kg/m²</div>
            </div>

            <div style={{ background: isDark ? 'rgba(30, 41, 59, 0.4)' : '#F8FAFC', padding: '0.85rem 1rem', borderRadius: '0.75rem', border: '1px solid rgba(148, 163, 184, 0.12)' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 600 }}>Smoking Status</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '2px' }}>{assessment.smoking_status}</div>
            </div>
          </div>
        </div>

        {/* 3. DIVERGING SHAP CHART */}
        <div className="glass-panel" style={{ padding: '2rem', borderRadius: '1.25rem' }}>
          <SHAPChart shapValues={prediction.shap_values} />
        </div>

        {/* 3.2 ALL 5 MODELS PREDICTION & ACCURACY BREAKDOWN */}
        {Array.isArray(prediction.all_models) && prediction.all_models.length > 0 && (
          <div className="glass-panel" style={{ padding: '2rem', borderRadius: '1.25rem', overflowX: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>
                  Multi-Model Analysis &amp; Model Accuracy
                </h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
                  All 5 models evaluated your assessment simultaneously. Below is each model&apos;s predicted risk alongside its validated test accuracy.
                </p>
              </div>
              <span className="badge badge-cyan">{prediction.all_models.length} Models Evaluated</span>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem', minWidth: '640px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-light)', color: 'var(--text-secondary)', textAlign: 'right' }}>
                  <th style={{ textAlign: 'left', padding: '0.7rem 0.6rem' }}>Model</th>
                  <th style={{ padding: '0.7rem 0.5rem' }}>Predicted Risk</th>
                  <th style={{ padding: '0.7rem 0.5rem', textAlign: 'center' }}>Risk Tier</th>
                  <th style={{ padding: '0.7rem 0.5rem' }}>Model Accuracy</th>
                  <th style={{ padding: '0.7rem 0.5rem' }}>Recall</th>
                  <th style={{ padding: '0.7rem 0.5rem' }}>ROC-AUC</th>
                </tr>
              </thead>
              <tbody>
                {prediction.all_models.map((m) => (
                  <tr
                    key={m.model_name}
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      background: m.is_active ? 'rgba(14, 165, 233, 0.08)' : 'transparent',
                      textAlign: 'right'
                    }}
                  >
                    <td style={{ textAlign: 'left', padding: '0.75rem 0.6rem', fontWeight: m.is_active ? 700 : 600, color: 'var(--text-primary)' }}>
                      {m.display_name || m.model_name}
                      {m.is_active && (
                        <span className="badge badge-cyan" style={{ marginLeft: '0.5rem', fontSize: '0.65rem', padding: '0.15rem 0.5rem' }}>
                          Active ★
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', fontFamily: 'monospace', fontWeight: 700, color: 'var(--cyan-bright)' }}>
                      {(Number(m.probability) * 100).toFixed(1)}%
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>
                      <RiskBadge category={m.risk_category} />
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', fontFamily: 'monospace', fontWeight: 700, color: 'var(--emerald-bright)' }}>
                      {m.accuracy !== undefined && m.accuracy !== null ? `${(Number(m.accuracy) * 100).toFixed(2)}%` : '—'}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', fontFamily: 'monospace' }}>
                      {m.recall !== undefined && m.recall !== null ? `${(Number(m.recall) * 100).toFixed(1)}%` : '—'}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem', fontFamily: 'monospace' }}>
                      {m.roc_auc !== undefined && m.roc_auc !== null ? Number(m.roc_auc).toFixed(4) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 3.5 MODEL PERFORMANCE & BENCHMARK PANEL */}
        <ModelPerformanceCard />

        {/* 4. PERSONALIZED RECOMMENDATION CARDS */}
        <div className="glass-panel" style={{ padding: '2rem', borderRadius: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem' }}>
            <Stethoscope size={22} color="#38BDF8" />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>
              Tailored Clinical & Lifestyle Guidance
            </h3>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.25rem'
            }}
          >
            {recommendations.map((rec, idx) => (
              <div
                key={idx}
                style={{
                  background: isDark ? 'rgba(30, 41, 59, 0.4)' : '#F8FAFC',
                  border: '1px solid rgba(148, 163, 184, 0.15)',
                  borderRadius: '1rem',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    {rec.icon}
                    <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{rec.title}</span>
                  </div>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '0.2rem 0.5rem',
                      borderRadius: '9999px',
                      background: rec.priority === 'High Priority' ? 'rgba(244, 63, 94, 0.15)' : 'rgba(56, 189, 248, 0.15)',
                      color: rec.priority === 'High Priority' ? '#FB7185' : '#38BDF8'
                    }}
                  >
                    {rec.priority}
                  </span>
                </div>
                <p style={{ fontSize: '0.85rem', color: isDark ? '#CBD5E1' : '#475569', lineHeight: 1.55 }}>
                  {rec.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
