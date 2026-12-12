import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../context/I18nContext';
import { assessmentAPI } from '../services/api';
import RiskBadge from '../components/RiskBadge';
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
  ShieldAlert,
  ArrowUpRight,
  Layers,
  Award
} from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [assessments, setAssessments] = useState([]);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [statsRes, historyRes] = await Promise.all([
          assessmentAPI.getStats(),
          assessmentAPI.getHistory()
        ]);
        setStats(statsRes.data?.data || null);
        setAssessments(historyRes.data?.data?.assessments || []);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  // Time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const healthTips = [
    {
      title: 'Target Resting Blood Pressure',
      body: 'Clinical studies show maintaining resting arterial pressure under 130/80 mmHg reduces primary ischemic stroke risk by up to 35%.'
    },
    {
      title: 'Postprandial Walking',
      body: 'A 15-minute gentle walk immediately after meals stabilizes blood glucose spikes, guarding against glycemic vascular inflammation.'
    },
    {
      title: 'Hydration & Blood Viscosity',
      body: 'Proper hydration prevents nocturnal hemoconcentration, lowering relative shear stress in cerebral micro-vessels.'
    }
  ];

  const currentTip = healthTips[new Date().getDate() % healthTips.length];

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '1rem 0' }}>
        <div className="glass-panel" style={{ height: '140px', borderRadius: '1.25rem', opacity: 0.6 }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.25rem' }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-panel" style={{ height: '110px', borderRadius: '1rem', opacity: 0.6 }} />
          ))}
        </div>
      </div>
    );
  }

  const hasData = assessments.length > 0;
  const latestAssessment = hasData ? assessments[0] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* 1. GREETING BANNER */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel border-gradient"
        style={{
          padding: '2.25rem 2.5rem',
          borderRadius: '1.5rem',
          background: isDark
            ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.12) 0%, rgba(99, 102, 241, 0.12) 100%)'
            : 'linear-gradient(135deg, rgba(14, 165, 233, 0.08) 0%, rgba(99, 102, 241, 0.08) 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1.5rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
            <span className="badge badge-cyan">Patient Portal</span>
            <span style={{ fontSize: '0.82rem', color: isDark ? '#94A3B8' : '#64748B' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.4rem)', fontWeight: 800, letterSpacing: '-0.02em' }}>
            {getGreeting()}, {user?.name ? user.name.split(' ')[0] : 'Patient'}
          </h1>
          <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.96rem', marginTop: '0.25rem' }}>
            Review your cerebrovascular biomarkers, longitudinal risk trends, and SHAP factor impact.
          </p>
        </div>

        <Link
          to="/assessment"
          className="btn btn-primary"
          style={{
            padding: '0.85rem 1.75rem',
            fontSize: '0.96rem',
            borderRadius: '0.85rem'
          }}
        >
          <PlusCircle size={18} />
          <span>New Risk Assessment</span>
        </Link>
      </motion.div>

      {/* 2. 4 KPI CARDS */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.25rem'
        }}
      >
        {/* Total Assessments */}
        <div className="glass-panel glass-panel-interactive" style={{ padding: '1.5rem', borderRadius: '1.125rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: isDark ? '#94A3B8' : '#64748B', textTransform: 'uppercase' }}>
              Total Assessments
            </span>
            <div style={{ width: '34px', height: '34px', borderRadius: '0.6rem', background: 'rgba(14, 165, 233, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38BDF8' }}>
              <Layers size={18} />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>
            {stats?.totalAssessments ?? assessments.length}
          </div>
          <div style={{ fontSize: '0.78rem', color: isDark ? '#64748B' : '#94A3B8', marginTop: '0.35rem' }}>
            Recorded in local encrypted storage
          </div>
        </div>

        {/* Latest Risk Score */}
        <div className="glass-panel glass-panel-interactive" style={{ padding: '1.5rem', borderRadius: '1.125rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: isDark ? '#94A3B8' : '#64748B', textTransform: 'uppercase' }}>
              Latest Risk Score
            </span>
            <div style={{ width: '34px', height: '34px', borderRadius: '0.6rem', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#818CF8' }}>
              <HeartPulse size={18} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem' }}>
            <span style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: stats?.latestRiskPercent > 50 ? '#FB7185' : stats?.latestRiskPercent > 20 ? '#F59E0B' : '#34D399' }}>
              {stats?.latestRiskPercent !== undefined ? `${stats.latestRiskPercent}%` : '—'}
            </span>
            {latestAssessment && <RiskBadge category={latestAssessment.risk_category} />}
          </div>
          <div style={{ fontSize: '0.78rem', color: isDark ? '#64748B' : '#94A3B8', marginTop: '0.35rem' }}>
            Statistical screening probability
          </div>
        </div>

        {/* Dominant Risk Factor */}
        <div className="glass-panel glass-panel-interactive" style={{ padding: '1.5rem', borderRadius: '1.125rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: isDark ? '#94A3B8' : '#64748B', textTransform: 'uppercase' }}>
              Primary Driver
            </span>
            <div style={{ width: '34px', height: '34px', borderRadius: '0.6rem', background: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F59E0B' }}>
              <Brain size={18} />
            </div>
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: '#F59E0B', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
            {stats?.dominantRiskFactor || 'None Identified'}
          </div>
          <div style={{ fontSize: '0.78rem', color: isDark ? '#64748B' : '#94A3B8', marginTop: '0.35rem' }}>
            Highest positive SHAP impact
          </div>
        </div>

        {/* Risk Trend */}
        <div className="glass-panel glass-panel-interactive" style={{ padding: '1.5rem', borderRadius: '1.125rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: isDark ? '#94A3B8' : '#64748B', textTransform: 'uppercase' }}>
              Risk Trajectory
            </span>
            <div style={{ width: '34px', height: '34px', borderRadius: '0.6rem', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34D399' }}>
              {stats?.riskTrend === 'down' ? <TrendingDown size={18} color="#34D399" /> : stats?.riskTrend === 'up' ? <TrendingUp size={18} color="#FB7185" /> : <Minus size={18} color="#38BDF8" />}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>
              {stats?.riskTrend === 'down' ? `↓ ${Math.abs(stats.trendDelta)}%` : stats?.riskTrend === 'up' ? `↑ ${Math.abs(stats.trendDelta)}%` : 'Stable'}
            </span>
          </div>
          <div style={{ fontSize: '0.78rem', color: isDark ? '#64748B' : '#94A3B8', marginTop: '0.35rem' }}>
            Compared to previous visit
          </div>
        </div>
      </div>

      {/* 3. CHARTS SECTION (Area & Radar) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '1.5rem'
        }}
      >
        {/* Timeline Area Chart */}
        <div className="glass-panel" style={{ padding: '1.75rem', borderRadius: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Longitudinal Risk Trend</h3>
              <p style={{ fontSize: '0.82rem', color: isDark ? '#94A3B8' : '#64748B' }}>
                Probability progression over recorded assessments
              </p>
            </div>
            <span className="badge badge-cyan">Temporal Curve</span>
          </div>

          {stats?.timeline && stats.timeline.length > 0 ? (
            <div style={{ width: '100%', height: '240px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke={isDark ? '#64748B' : '#94A3B8'} fontSize={12} tickLine={false} />
                  <YAxis stroke={isDark ? '#64748B' : '#94A3B8'} fontSize={12} domain={[0, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(15, 23, 42, 0.92)',
                      border: '1px solid rgba(148, 163, 184, 0.25)',
                      borderRadius: '0.65rem',
                      color: '#FFF',
                      fontSize: '0.85rem'
                    }}
                    formatter={(val) => [`${val}% Risk Score`, 'Probability']}
                  />
                  <Area type="monotone" dataKey="riskScore" stroke="#38BDF8" strokeWidth={2.5} fillOpacity={1} fill="url(#riskGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isDark ? '#64748B' : '#94A3B8', fontSize: '0.9rem' }}>
              Complete assessments to visualize longitudinal risk progression.
            </div>
          )}
        </div>

        {/* Factor Radar Chart */}
        <div className="glass-panel" style={{ padding: '1.75rem', borderRadius: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Clinical Factor Distribution</h3>
              <p style={{ fontSize: '0.82rem', color: isDark ? '#94A3B8' : '#64748B' }}>
                SHAP relative impact weighting across health metrics
              </p>
            </div>
            <span className="badge badge-emerald">SHAP Radar</span>
          </div>

          {stats?.factorRadar && stats.factorRadar.length > 0 ? (
            <div style={{ width: '100%', height: '240px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart outerRadius={85} data={stats.factorRadar}>
                  <PolarGrid stroke={isDark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(148, 163, 184, 0.3)'} />
                  <PolarAngleAxis dataKey="factor" stroke={isDark ? '#94A3B8' : '#475569'} fontSize={11} />
                  <PolarRadiusAxis stroke={isDark ? '#64748B' : '#94A3B8'} fontSize={10} />
                  <Radar name="Impact Weight" dataKey="impact" stroke="#10B981" fill="#10B981" fillOpacity={0.25} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isDark ? '#64748B' : '#94A3B8', fontSize: '0.9rem' }}>
              No feature attribution data available yet.
            </div>
          )}
        </div>
      </div>

      {/* 4. RECENT ASSESSMENTS TABLE */}
      <div className="glass-panel" style={{ padding: '1.75rem', borderRadius: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Recent Clinical Assessments</h3>
            <p style={{ fontSize: '0.82rem', color: isDark ? '#94A3B8' : '#64748B' }}>
              Historical screenings evaluated under the active stroke model
            </p>
          </div>
          <Link to="/history" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#38BDF8', fontSize: '0.88rem', fontWeight: 600 }}>
            <span>View Complete History</span>
            <ArrowUpRight size={16} />
          </Link>
        </div>

        {hasData ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.22)'}` }}>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600 }}>Date</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600 }}>Risk Score</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600 }}>Classification</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600 }}>Glucose / BP</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600 }}>BMI</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600, textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {assessments.slice(0, 5).map((item) => (
                  <tr
                    key={item.id}
                    style={{
                      borderBottom: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(148, 163, 184, 0.15)'}`,
                      transition: 'background 0.2s'
                    }}
                  >
                    <td style={{ padding: '0.9rem 1rem', fontWeight: 500 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Calendar size={15} color="#64748B" />
                        <span>{new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                    </td>
                    <td style={{ padding: '0.9rem 1rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                      {(item.probability * 100).toFixed(1)}%
                    </td>
                    <td style={{ padding: '0.9rem 1rem' }}>
                      <RiskBadge category={item.risk_category} />
                    </td>
                    <td style={{ padding: '0.9rem 1rem', color: isDark ? '#CBD5E1' : '#475569' }}>
                      {item.assessment?.avg_glucose_level ? `${item.assessment.avg_glucose_level} mg/dL` : '—'} • {item.assessment?.hypertension === 1 ? 'HTN +' : 'HTN -'}
                    </td>
                    <td style={{ padding: '0.9rem 1rem', color: isDark ? '#CBD5E1' : '#475569' }}>
                      {item.assessment?.bmi || '—'}
                    </td>
                    <td style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>
                      <Link
                        to={`/assessment/${item.id}`}
                        className="btn btn-outline"
                        style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
                      >
                        <FileText size={14} />
                        <span>View Report</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ padding: '3rem 1.5rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '1rem', background: 'rgba(14, 165, 233, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38BDF8' }}>
              <Activity size={30} />
            </div>
            <h4 style={{ fontSize: '1.2rem', fontWeight: 700 }}>No Assessments Completed Yet</h4>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', maxWidth: '400px', fontSize: '0.9rem', lineHeight: 1.5 }}>
              Begin your first clinical evaluation to establish a baseline cerebrovascular risk score.
            </p>
            <Link to="/assessment" className="btn btn-primary" style={{ marginTop: '0.5rem' }}>
              <PlusCircle size={17} />
              <span>Start Assessment</span>
            </Link>
          </div>
        )}
      </div>

      {/* 5. DAILY CLINICAL HEALTH TIP CARD */}
      <div
        style={{
          background: isDark ? 'rgba(30, 41, 59, 0.5)' : '#FFFFFF',
          border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(56, 189, 248, 0.35)'}`,
          borderRadius: '1.25rem',
          padding: '1.5rem 1.75rem',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '1.25rem'
        }}
      >
        <div style={{ width: '42px', height: '42px', borderRadius: '0.75rem', background: 'rgba(56, 189, 248, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38BDF8', flexShrink: 0 }}>
          <Sparkles size={22} />
        </div>
        <div>
          <div style={{ color: '#38BDF8', fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.2rem' }}>
            Daily Preventive Health Tip
          </div>
          <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.35rem' }}>
            {currentTip.title}
          </h4>
          <p style={{ fontSize: '0.88rem', color: isDark ? '#CBD5E1' : '#475569', lineHeight: 1.55 }}>
            {currentTip.body}
          </p>
        </div>
      </div>
    </div>
  );
}
