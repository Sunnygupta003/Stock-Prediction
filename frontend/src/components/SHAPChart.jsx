import React from 'react';
import { ArrowUpRight, ArrowDownRight, Sparkles, HelpCircle } from 'lucide-react';

const FEATURE_META = {
  age: {
    label: 'Patient Age',
    increaseNote: 'Your age increased your estimated risk score (arterial elasticity naturally declines over time).',
    decreaseNote: 'Your younger age actively lowered your cerebrovascular risk profile.'
  },
  avg_glucose_level: {
    label: 'Blood Glucose Level',
    increaseNote: 'Elevated blood sugar increased your score (high glucose causes arterial endothelial inflammation).',
    decreaseNote: 'Controlled blood glucose lowered your risk score and protects micro-vessels.'
  },
  hypertension: {
    label: 'Hypertension History',
    increaseNote: 'Elevated arterial pressure increased your risk (sustained high pressure strains cerebral vessels).',
    decreaseNote: 'Normal baseline blood pressure provided protective cardiovascular benefit.'
  },
  heart_disease: {
    label: 'Heart Disease History',
    increaseNote: 'Cardiovascular condition increased risk due to potential clot formation / embolisms.',
    decreaseNote: 'Absence of heart disease reduced your overall risk profile.'
  },
  bmi: {
    label: 'Body Mass Index (BMI)',
    increaseNote: 'Elevated body mass increased metabolic strain and inflammatory markers.',
    decreaseNote: 'Healthy body mass index reduced strain on cardiovascular systems.'
  },
  smoking_status: {
    label: 'Smoking Status',
    increaseNote: 'Tobacco exposure significantly increased risk by accelerating arterial stiffness.',
    decreaseNote: 'Non-smoking status protected cerebral blood flow.'
  },
  work_type: {
    label: 'Work Strain / Type',
    increaseNote: 'Occupational stress patterns contributed positively to risk.',
    decreaseNote: 'Work lifestyle profile exerted a mild protective effect.'
  },
  Residence_type: {
    label: 'Residence Environment',
    increaseNote: 'Urban/rural environmental factors influenced risk slightly.',
    decreaseNote: 'Residence environment exerted neutral/protective impact.'
  },
  ever_married: {
    label: 'Social / Marital Status',
    increaseNote: 'Cohort demographic correlation influenced prediction.',
    decreaseNote: 'Demographic factor contributed neutrally or protectively.'
  },
  gender: {
    label: 'Biological Gender',
    increaseNote: 'Epidemiological gender cohort weighting applied by the model.',
    decreaseNote: 'Epidemiological cohort weighting lowered relative baseline risk.'
  }
};

export default function SHAPChart({ shapValues }) {
  if (!shapValues || Object.keys(shapValues).length === 0) {
    return (
      <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic', padding: '1rem 0' }}>
        No feature attribution data available for this prediction.
      </div>
    );
  }

  // Convert to array and sort by absolute contribution
  const items = Object.entries(shapValues).map(([key, val]) => {
    const numVal = Number(val) || 0;
    const meta = FEATURE_META[key] || {
      label: key,
      increaseNote: `This factor increased your risk score by +${numVal.toFixed(3)}.`,
      decreaseNote: `This factor reduced your risk score by ${numVal.toFixed(3)}.`
    };
    return {
      key,
      label: meta.label,
      value: numVal,
      absVal: Math.abs(numVal),
      note: numVal >= 0 ? meta.increaseNote : meta.decreaseNote
    };
  });

  items.sort((a, b) => b.absVal - a.absVal);

  const maxAbs = Math.max(...items.map((i) => i.absVal), 0.05);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Sparkles size={18} color="#38BDF8" />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>
            Explainable AI: Feature Attribution (SHAP)
          </h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.78rem', fontWeight: 600 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#38BDF8' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#0EA5E9' }}></span>
            Reduces Risk (Protective)
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#FB7185' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#F43F5E' }}></span>
            Increases Risk
          </div>
        </div>
      </div>

      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
        Sorted by magnitude of clinical impact. The diverging bars show whether each indicator pushed your score higher or provided protective reduction.
      </p>

      {/* Diverging Bars List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.25rem' }}>
        {items.map((item) => {
          const isPositive = item.value >= 0;
          const barWidthPercent = Math.min(100, Math.round((item.absVal / maxAbs) * 100));

          return (
            <div
              key={item.key}
              style={{
                background: 'rgba(30, 41, 59, 0.4)',
                border: '1px solid rgba(148, 163, 184, 0.12)',
                borderRadius: '0.75rem',
                padding: '0.85rem 1rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                  {item.label}
                </span>
                <span
                  style={{
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    color: isPositive ? '#FB7185' : '#38BDF8',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}
                >
                  {isPositive ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                  {isPositive ? `+${item.value.toFixed(3)}` : item.value.toFixed(3)}
                </span>
              </div>

              {/* Diverging Center-Aligned Bar Track */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 2px 1fr',
                  alignItems: 'center',
                  height: '8px',
                  background: 'rgba(15, 23, 42, 0.7)',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  margin: '0.4rem 0'
                }}
              >
                {/* Left side (Negative / Protective) */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', height: '100%' }}>
                  {!isPositive && (
                    <div
                      style={{
                        width: `${barWidthPercent}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #0EA5E9, #38BDF8)',
                        borderRadius: '4px 0 0 4px',
                        transition: 'width 0.5s ease'
                      }}
                    />
                  )}
                </div>

                {/* Center Zero Divider */}
                <div style={{ width: '2px', height: '100%', background: 'rgba(148, 163, 184, 0.4)' }} />

                {/* Right side (Positive / Risk) */}
                <div style={{ display: 'flex', justifyContent: 'flex-start', height: '100%' }}>
                  {isPositive && (
                    <div
                      style={{
                        width: `${barWidthPercent}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #F43F5E, #FB7185)',
                        borderRadius: '0 4px 4px 0',
                        transition: 'width 0.5s ease'
                      }}
                    />
                  )}
                </div>
              </div>

              {/* Plain Language Interpretation */}
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.45, marginTop: '0.35rem' }}>
                {item.note}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
