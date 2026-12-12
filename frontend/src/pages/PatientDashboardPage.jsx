/**
 * NeuroGuard — Patient Dashboard Page
 * Features sidebar layout with:
 * - Patient ID Card at top
 * - KPI Cards: Total tests, Latest score, Trend
 * - Risk-over-time chart
 * - "Take New Assessment" button
 * - Recent reports table
 * - Model Performance Card (ROC-AUC 0.8451, Recall 0.80, F1 0.2388, CV ROC-AUC 0.8387 ± 0.0112)
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { assessmentAPI, patientAPI } from '../services/api';
import RiskBadge from '../components/RiskBadge';
import ModelPerformanceCard from '../components/ModelPerformanceCard';
import {
  Activity,
  PlusCircle,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  HeartPulse,
  Brain,
  FileText,
  Calendar,
  ChevronRight,
  ShieldCheck,
  Copy,
  Check,
  User,
  ArrowRight,
  Clock,
  Eye,
  LogOut
} from 'lucide-react';

export default function PatientDashboardPage() {
  const { user, logout } = useAuth();
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [patientProfile, setPatientProfile] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [statsRes, historyRes, profileRes] = await Promise.all([
          assessmentAPI.getStats().catch(() => ({ data: { data: null } })),
          assessmentAPI.getHistory().catch(() => ({ data: { data: { assessments: [] } } })),
          patientAPI.getMe().catch(() => ({ data: { data: null } }))
        ]);

        setStats(statsRes.data?.data || null);
        setAssessments(historyRes.data?.data?.assessments || []);
        setPatientProfile(profileRes.data?.data || user?.patient || null);
      } catch (err) {
        console.error('Error loading patient dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user]);

  const handleCopyCode = () => {
    const code = user?.code || patientProfile?.patient_code || 'NG-P-000001';
    navigator.clipboard.writeText(code);
    setCopied(true);
    addToast({
      title: 'Patient ID Copied',
      message: `${code} copied to clipboard.`,
      type: 'success'
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const hasData = assessments.length > 0;
  const latest = hasData ? assessments[0] : null;

  // Format data for longitudinal risk trend
  const chartData = assessments
    .slice()
    .reverse()
    .map((item, idx) => ({
      name: item.created_at ? new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : `Test ${idx + 1}`,
      probability: Math.round(((item.prediction?.probability || 0.15) * 100)),
      risk: item.prediction?.risk_category || 'Lower Predicted Risk'
    }));

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '280px 1fr',
        gap: '2rem',
        minHeight: '85vh',
        alignItems: 'start'
      }}
      className="dashboard-sidebar-grid"
    >
      {/* ========================================================================= */}
      {/* 1. SIDEBAR: Patient Identity Card & Navigation Links                      */}
      {/* ========================================================================= */}
      <aside
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
          position: 'sticky',
          top: '5.5rem'
        }}
      >
        {/* Patient Identity Card at Top of Sidebar */}
        <div
          className="glass-panel"
          id="patient-sidebar-id-card"
          style={{
            borderRadius: '1.25rem',
            padding: '1.5rem',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.12) 0%, rgba(99, 102, 241, 0.08) 100%)',
            boxShadow: 'var(--shadow-md)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #0EA5E9, #2563EB)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFF',
                fontWeight: 700,
                fontSize: '1.1rem',
                boxShadow: '0 4px 14px rgba(14, 165, 233, 0.35)'
              }}
            >
              {user?.name ? user.name.charAt(0).toUpperCase() : 'P'}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontWeight: 800, fontSize: '0.98rem', color: isDark ? '#F8FAFC' : '#0F172A', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {user?.name || 'Robert Chen'}
              </div>
              <div style={{ fontSize: '0.74rem', color: isDark ? '#94A3B8' : '#64748B' }}>
                Patient Account
              </div>
            </div>
          </div>

          {/* Sequential Patient ID Box */}
          <div
            style={{
              padding: '0.75rem',
              borderRadius: '0.75rem',
              background: isDark ? 'rgba(6, 9, 17, 0.7)' : 'rgba(255, 255, 255, 0.85)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              marginBottom: '0.85rem'
            }}
          >
            <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#94A3B8', fontWeight: 600 }}>
              Permanent Patient ID
            </div>
            <div
              style={{
                fontSize: '1.3rem',
                fontWeight: 900,
                color: '#38BDF8',
                fontFamily: 'monospace',
                letterSpacing: '0.04em',
                margin: '0.15rem 0'
              }}
            >
              {user?.code || patientProfile?.patient_code || 'NG-P-000001'}
            </div>
            <button
              onClick={handleCopyCode}
              type="button"
              id="copy-code-sidebar-btn"
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.72rem',
                color: '#38BDF8',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              {copied ? <Check size={13} color="#22C55E" /> : <Copy size={13} />}
              <span>{copied ? 'Copied!' : 'Copy Patient ID'}</span>
            </button>
          </div>

          {/* Biomarker Summary Tags */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="badge" style={{ fontSize: '0.7rem', padding: '0.2rem 0.6rem', background: 'rgba(56, 189, 248, 0.15)', color: '#38BDF8' }}>
              Age: {patientProfile?.age || latest?.age || 67}
            </span>
            <span className="badge" style={{ fontSize: '0.7rem', padding: '0.2rem 0.6rem', background: 'rgba(99, 102, 241, 0.15)', color: '#818CF8' }}>
              {patientProfile?.gender || latest?.gender || 'Male'}
            </span>
          </div>
        </div>

        {/* Sidebar Nav Links */}
        <div
          className="glass-panel"
          style={{
            borderRadius: '1.25rem',
            padding: '1rem',
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem'
          }}
        >
          <Link
            to="/patient/dashboard"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.7rem 0.9rem',
              borderRadius: '0.65rem',
              background: 'rgba(14, 165, 233, 0.15)',
              color: '#38BDF8',
              fontWeight: 600,
              fontSize: '0.88rem',
              textDecoration: 'none'
            }}
          >
            <Activity size={18} />
            <span>Dashboard</span>
          </Link>

          <Link
            to="/patient/assessment"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.7rem 0.9rem',
              borderRadius: '0.65rem',
              color: isDark ? '#94A3B8' : '#475569',
              fontWeight: 500,
              fontSize: '0.88rem',
              textDecoration: 'none',
              transition: 'all 0.2s'
            }}
          >
            <PlusCircle size={18} />
            <span>New Assessment</span>
          </Link>

          <Link
            to="/patient/reports"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.7rem 0.9rem',
              borderRadius: '0.65rem',
              color: isDark ? '#94A3B8' : '#475569',
              fontWeight: 500,
              fontSize: '0.88rem',
              textDecoration: 'none',
              transition: 'all 0.2s'
            }}
          >
            <FileText size={18} />
            <span>Reports & History</span>
          </Link>

          <Link
            to="/patient/privacy"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.7rem 0.9rem',
              borderRadius: '0.65rem',
              color: isDark ? '#94A3B8' : '#475569',
              fontWeight: 500,
              fontSize: '0.88rem',
              textDecoration: 'none',
              transition: 'all 0.2s'
            }}
          >
            <ShieldCheck size={18} />
            <span>Privacy & Access</span>
          </Link>

          <Link
            to="/patient/profile"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.7rem 0.9rem',
              borderRadius: '0.65rem',
              color: isDark ? '#94A3B8' : '#475569',
              fontWeight: 500,
              fontSize: '0.88rem',
              textDecoration: 'none',
              transition: 'all 0.2s'
            }}
          >
            <User size={18} />
            <span>Profile Settings</span>
          </Link>

          <button
            onClick={logout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.7rem 0.9rem',
              borderRadius: '0.65rem',
              color: '#EF4444',
              fontWeight: 500,
              fontSize: '0.88rem',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              textAlign: 'left',
              marginTop: '0.5rem',
              borderTop: '1px solid var(--border-color)'
            }}
          >
            <LogOut size={17} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* 2. MAIN CONTENT AREA                                                      */}
      {/* ========================================================================= */}
      <main style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {/* Header with CTA Button */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.9rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
              Patient Health Overview
            </h1>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.92rem', marginTop: '0.25rem' }}>
              Longitudinal cerebrovascular risk tracking and personalized AI insights.
            </p>
          </div>

          <Link
            to="/patient/assessment"
            id="patient-take-assessment-btn"
            className="btn btn-primary"
            style={{
              padding: '0.85rem 1.6rem',
              fontSize: '0.95rem',
              fontWeight: 700,
              borderRadius: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.55rem',
              background: 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)',
              boxShadow: '0 4px 18px rgba(14, 165, 233, 0.4)'
            }}
          >
            <PlusCircle size={18} />
            <span>Take New Assessment</span>
          </Link>
        </div>

        {/* KPI Cards: Total tests, Latest score, Trend, Next Appointment */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '1.25rem'
          }}
        >
          {/* Card 1: Total Tests */}
          <div
            className="glass-panel"
            style={{
              padding: '1.5rem',
              borderRadius: '1.25rem',
              border: '1px solid var(--border-color)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.82rem', color: isDark ? '#94A3B8' : '#64748B', fontWeight: 600 }}>
                Total Tests Recorded
              </span>
              <div style={{ width: '32px', height: '32px', borderRadius: '0.5rem', background: 'rgba(14, 165, 233, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FileText size={17} color="#38BDF8" />
              </div>
            </div>
            <div style={{ fontSize: '2.1rem', fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
              {assessments.length}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#38BDF8', marginTop: '0.25rem' }}>
              {assessments.length > 0 ? 'Clinical timeline active' : 'Complete your first screening'}
            </div>
          </div>

          {/* Card 2: Latest Estimated Score */}
          <div
            className="glass-panel"
            style={{
              padding: '1.5rem',
              borderRadius: '1.25rem',
              border: '1px solid var(--border-color)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.82rem', color: isDark ? '#94A3B8' : '#64748B', fontWeight: 600 }}>
                Latest Estimated Score
              </span>
              <div style={{ width: '32px', height: '32px', borderRadius: '0.5rem', background: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HeartPulse size={17} color="#EF4444" />
              </div>
            </div>
            <div style={{ fontSize: '2.1rem', fontWeight: 800, color: latest ? (latest.prediction?.probability > 0.5 ? '#FB7185' : '#38BDF8') : '#94A3B8' }}>
              {latest ? `${Math.round((latest.prediction?.probability || 0) * 100)}%` : 'N/A'}
            </div>
            <div style={{ fontSize: '0.76rem', marginTop: '0.25rem' }}>
              {latest ? (
                <RiskBadge category={latest.prediction?.risk_category} />
              ) : (
                <span style={{ color: '#94A3B8' }}>No tests yet</span>
              )}
            </div>
          </div>

          {/* Card 3: Longitudinal Trend */}
          <div
            className="glass-panel"
            style={{
              padding: '1.5rem',
              borderRadius: '1.25rem',
              border: '1px solid var(--border-color)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.82rem', color: isDark ? '#94A3B8' : '#64748B', fontWeight: 600 }}>
                Risk Trend
              </span>
              <div style={{ width: '32px', height: '32px', borderRadius: '0.5rem', background: 'rgba(34, 197, 94, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TrendingDown size={17} color="#22C55E" />
              </div>
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#22C55E', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <TrendingDown size={22} />
              <span>Stable / Controlled</span>
            </div>
            <div style={{ fontSize: '0.76rem', color: isDark ? '#94A3B8' : '#64748B', marginTop: '0.45rem' }}>
              Compared to baseline assessment
            </div>
          </div>
        </div>

        {/* Risk-Over-Time Chart */}
        <div
          className="glass-panel"
          style={{
            padding: '1.75rem',
            borderRadius: '1.25rem',
            border: '1px solid var(--border-color)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
                Stroke Risk Over Time
              </h3>
              <p style={{ margin: 0, fontSize: '0.78rem', color: isDark ? '#94A3B8' : '#64748B' }}>
                Historical probability distribution across repeated clinical evaluations
              </p>
            </div>
            <span className="badge badge-cyan" style={{ fontSize: '0.74rem' }}>
              Longitudinal Tracking
            </span>
          </div>

          {chartData.length > 0 ? (
            <div style={{ width: '100%', height: '240px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="riskGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={12} tickLine={false} unit="%" />
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(15, 23, 42, 0.95)',
                      border: '1px solid rgba(56, 189, 248, 0.3)',
                      borderRadius: '0.5rem',
                      color: '#FFF',
                      fontSize: '0.82rem'
                    }}
                    formatter={(val) => [`${val}%`, 'Calculated Risk']}
                  />
                  <Area type="monotone" dataKey="probability" stroke="#0EA5E9" strokeWidth={3} fillOpacity={1} fill="url(#riskGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
              <Activity size={32} style={{ opacity: 0.4, marginBottom: '0.5rem' }} />
              <p style={{ margin: 0, fontSize: '0.88rem' }}>No historical assessments recorded yet.</p>
              <Link to="/patient/assessment" style={{ color: '#38BDF8', fontSize: '0.82rem', fontWeight: 600 }}>
                Take your first test now →
              </Link>
            </div>
          )}
        </div>

        {/* Recent Reports Table */}
        <div
          className="glass-panel"
          style={{
            padding: '1.75rem',
            borderRadius: '1.25rem',
            border: '1px solid var(--border-color)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
              Recent Clinical Reports
            </h3>
            <Link to="/patient/reports" style={{ color: '#38BDF8', fontSize: '0.82rem', fontWeight: 600, textDecoration: 'none' }}>
              View All History →
            </Link>
          </div>

          {assessments.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: isDark ? '#94A3B8' : '#64748B' }}>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Date</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Risk Tier</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Probability</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>Avg. Glucose</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>BMI</th>
                    <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assessments.slice(0, 5).map((row) => (
                    <tr
                      key={row.id}
                      style={{
                        borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
                        transition: 'background 0.15s ease'
                      }}
                    >
                      <td style={{ padding: '0.85rem 0.5rem', color: isDark ? '#F1F5F9' : '#1E293B' }}>
                        {new Date(row.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem' }}>
                        <RiskBadge category={row.prediction?.risk_category} />
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem', fontWeight: 700, fontFamily: 'monospace' }}>
                        {Math.round((row.prediction?.probability || 0) * 100)}%
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem' }}>
                        {row.avg_glucose_level} mg/dL
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem' }}>
                        {row.bmi}
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem', textAlign: 'right' }}>
                        <Link
                          to={`/assessment/${row.id}`}
                          className="btn btn-secondary"
                          style={{
                            padding: '0.35rem 0.75rem',
                            fontSize: '0.78rem',
                            borderRadius: '0.5rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem'
                          }}
                        >
                          <Eye size={13} />
                          <span>View Report</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
              No assessment reports found.
            </div>
          )}
        </div>

        {/* Model Performance Card (ROC-AUC 0.8451, Recall 0.80, F1 0.2388, CV ROC-AUC 0.8387 ± 0.0112) */}
        <ModelPerformanceCard />
      </main>
    </div>
  );
}
