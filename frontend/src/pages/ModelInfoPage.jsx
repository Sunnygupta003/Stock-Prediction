import React, { useState, useEffect } from 'react';
import { modelAPI } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { AlertTriangle, Award } from 'lucide-react';

export default function ModelInfoPage() {
  const { isDark } = useTheme();
  const [modelInfo, setModelInfo] = useState(null);
  const [selectedModelKey, setSelectedModelKey] = useState('lightgbm');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchModel = async () => {
      try {
        const res = await modelAPI.getInfo();
        if (res.data?.success) {
          const data = res.data.data;
          setModelInfo(data);
          const best = data?.comparison?.best_model || data?.model?.model_name;
          if (best) setSelectedModelKey(best);
        }
      } catch (err) {
        console.error('Failed to fetch model info:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchModel();
  }, []);

  const comparisonModels = modelInfo?.comparison?.models || [];
  const bestModelKey = modelInfo?.comparison?.best_model || modelInfo?.model?.model_name || 'lightgbm';
  const selectedModel =
    comparisonModels.find((m) => m.model === selectedModelKey) ||
    comparisonModels.find((m) => m.model === bestModelKey) ||
    comparisonModels[0] ||
    null;

  const cm = selectedModel?.test_tuned || { tn: 634, fp: 338, fn: 9, tp: 41 };
  const activeMetrics = selectedModel?.test_tuned || modelInfo?.model?.metrics || {};

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2.25rem' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem', flexWrap: 'wrap' }}>
          <span className="badge badge-cyan">5-Model Clinical Benchmark</span>
          <span className="badge badge-emerald">Active: {bestModelKey}</span>
        </div>
        <h1 style={{ fontSize: 'clamp(1.9rem, 4vw, 2.6rem)', fontWeight: 800, letterSpacing: '-0.025em' }}>
          Model Transparency &amp; Benchmark Comparison
        </h1>
        <p style={{ color: isDark ? '#94A3B8' : '#475569', fontSize: '1rem', lineHeight: 1.6, maxWidth: '760px', marginTop: '0.4rem' }}>
          Stratified 80/20 split on 5,109 cleaned stroke records (4.87% positive) with 5-fold cross-validation, SMOTE inside training folds only, and CV-tuned F2 decision thresholds.
        </p>
      </div>

      {/* Top KPI Cards for Selected Model */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1.25rem'
        }}
      >
        <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>ROC-AUC ({selectedModel?.display_name || 'Active'})</div>
          <div style={{ fontSize: '2.1rem', fontWeight: 800, color: 'var(--cyan-bright)', fontFamily: 'var(--font-heading)', marginTop: '0.25rem' }}>
            {activeMetrics.roc_auc !== undefined ? Number(activeMetrics.roc_auc).toFixed(4) : '0.8243'}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
            Held-out test set discrimination
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Recall (Sensitivity)</div>
          <div style={{ fontSize: '2.1rem', fontWeight: 800, color: 'var(--emerald-bright)', fontFamily: 'var(--font-heading)', marginTop: '0.25rem' }}>
            {activeMetrics.recall !== undefined ? `${(Number(activeMetrics.recall) * 100).toFixed(1)}%` : '82.0%'}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
            Tuned threshold: {selectedModel?.tuned_threshold ?? 0.36}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>PR-AUC (Avg Precision)</div>
          <div style={{ fontSize: '2.1rem', fontWeight: 800, color: 'var(--indigo-bright)', fontFamily: 'var(--font-heading)', marginTop: '0.25rem' }}>
            {activeMetrics.pr_auc !== undefined ? Number(activeMetrics.pr_auc).toFixed(4) : '0.1957'}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
            Baseline prevalence: 0.0489
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: '1rem' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>F2 Score / MCC</div>
          <div style={{ fontSize: '2.1rem', fontWeight: 800, color: 'var(--amber-primary)', fontFamily: 'var(--font-heading)', marginTop: '0.25rem' }}>
            {activeMetrics.f2 !== undefined ? Number(activeMetrics.f2).toFixed(4) : '0.3541'}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
            MCC: {activeMetrics.mcc !== undefined ? Number(activeMetrics.mcc).toFixed(4) : '0.2109'}
          </div>
        </div>
      </div>

      {/* Full Comparison Table */}
      <div className="glass-panel" style={{ padding: '1.75rem', borderRadius: '1.25rem', overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>
              All Models Comparison (Held-Out Test Set @ Tuned Threshold)
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
              Click any model row to inspect its confusion matrix below. ★ marks the active best model by Recall + ROC-AUC.
            </p>
          </div>
          {loading && <span className="badge badge-cyan">Loading metrics...</span>}
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem', minWidth: '780px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-light)', color: 'var(--text-secondary)', textAlign: 'right' }}>
              <th style={{ textAlign: 'left', padding: '0.75rem 0.6rem' }}>Model</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Thresh</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Accuracy</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Precision</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Recall</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>Specificity</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>F1</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>ROC-AUC</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>PR-AUC</th>
              <th style={{ padding: '0.75rem 0.5rem' }}>MCC</th>
            </tr>
          </thead>
          <tbody>
            {comparisonModels.map((row) => {
              const m = row.test_tuned || {};
              const isSelected = row.model === selectedModel?.model;
              const isBest = row.model === bestModelKey;
              return (
                <tr
                  key={row.model}
                  onClick={() => setSelectedModelKey(row.model)}
                  style={{
                    cursor: 'pointer',
                    borderBottom: '1px solid var(--border-subtle)',
                    background: isSelected ? 'rgba(14, 165, 233, 0.1)' : 'transparent',
                    transition: 'background 0.15s ease',
                    textAlign: 'right'
                  }}
                >
                  <td style={{ textAlign: 'left', padding: '0.8rem 0.6rem', fontWeight: isSelected ? 700 : 600, color: 'var(--text-primary)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                      {isBest && <Award size={15} color="#F59E0B" />}
                      <span>{row.display_name}{isBest ? ' ★' : ''}</span>
                    </span>
                  </td>
                  <td style={{ padding: '0.8rem 0.5rem', fontFamily: 'monospace' }}>{Number(row.tuned_threshold).toFixed(2)}</td>
                  <td style={{ padding: '0.8rem 0.5rem', fontFamily: 'monospace' }}>{Number(m.accuracy).toFixed(4)}</td>
                  <td style={{ padding: '0.8rem 0.5rem', fontFamily: 'monospace' }}>{Number(m.precision).toFixed(4)}</td>
                  <td style={{ padding: '0.8rem 0.5rem', fontFamily: 'monospace', color: 'var(--emerald-bright)', fontWeight: 700 }}>{Number(m.recall).toFixed(4)}</td>
                  <td style={{ padding: '0.8rem 0.5rem', fontFamily: 'monospace' }}>{Number(m.specificity).toFixed(4)}</td>
                  <td style={{ padding: '0.8rem 0.5rem', fontFamily: 'monospace' }}>{Number(m.f1).toFixed(4)}</td>
                  <td style={{ padding: '0.8rem 0.5rem', fontFamily: 'monospace', color: 'var(--cyan-bright)', fontWeight: 700 }}>{Number(m.roc_auc).toFixed(4)}</td>
                  <td style={{ padding: '0.8rem 0.5rem', fontFamily: 'monospace' }}>{Number(m.pr_auc).toFixed(4)}</td>
                  <td style={{ padding: '0.8rem 0.5rem', fontFamily: 'monospace' }}>{Number(m.mcc).toFixed(4)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Selected Model Confusion Matrix & Dataset Facts */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.5rem'
        }}
      >
        {/* Confusion Matrix */}
        <div className="glass-panel" style={{ padding: '2rem', borderRadius: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>
              Confusion Matrix
            </h3>
            {comparisonModels.length > 0 && (
              <select
                aria-label="Select model for confusion matrix"
                className="form-select"
                style={{ width: 'auto', minWidth: '200px', padding: '0.45rem 0.75rem', fontSize: '0.82rem' }}
                value={selectedModel?.model || ''}
                onChange={(e) => setSelectedModelKey(e.target.value)}
              >
                {comparisonModels.map((m) => (
                  <option key={m.model} value={m.model}>
                    {m.display_name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            Evaluated on held-out 20% test split (1,022 patient records) at threshold {selectedModel?.tuned_threshold ?? 0.36}.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem', textAlign: 'center' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '1.25rem', borderRadius: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#34D399', textTransform: 'uppercase' }}>True Negatives (TN)</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 900, fontFamily: 'var(--font-heading)', margin: '0.25rem 0' }}>{cm.tn}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Correctly identified non-stroke</div>
            </div>

            <div style={{ background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '1.25rem', borderRadius: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#F59E0B', textTransform: 'uppercase' }}>False Positives (FP)</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 900, fontFamily: 'var(--font-heading)', margin: '0.25rem 0' }}>{cm.fp}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Flagged for preventive follow-up</div>
            </div>

            <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '1.25rem', borderRadius: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#FB7185', textTransform: 'uppercase' }}>False Negatives (FN)</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 900, fontFamily: 'var(--font-heading)', margin: '0.25rem 0' }}>{cm.fn}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Missed positive cases</div>
            </div>

            <div style={{ background: 'rgba(14, 165, 233, 0.12)', border: '1px solid rgba(14, 165, 233, 0.3)', padding: '1.25rem', borderRadius: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38BDF8', textTransform: 'uppercase' }}>True Positives (TP)</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 900, fontFamily: 'var(--font-heading)', margin: '0.25rem 0' }}>{cm.tp}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Correctly flagged vulnerable</div>
            </div>
          </div>
        </div>

        {/* Dataset Facts */}
        <div className="glass-panel" style={{ padding: '2rem', borderRadius: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Dataset &amp; Pipeline Methodology</h3>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            Trained on the Kaggle stroke dataset (5,110 rows; 5,109 after dropping the single gender=&quot;Other&quot; row) across 10 clinical and demographic features.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ color: 'var(--text-muted)' }}>Positive Prevalence:</span>
              <span style={{ fontWeight: 700 }}>249 events (4.87%)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ color: 'var(--text-muted)' }}>Missing BMI (201 nulls):</span>
              <span style={{ fontWeight: 700 }}>Median imputation + StandardScaler</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ color: 'var(--text-muted)' }}>Imbalance Handling:</span>
              <span style={{ fontWeight: 700 }}>SMOTE inside imblearn Pipeline (no leakage)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}>
              <span style={{ color: 'var(--text-muted)' }}>SHAP Explainers:</span>
              <span style={{ fontWeight: 700 }}>Linear / Tree / Kernel per model</span>
            </div>
          </div>
        </div>
      </div>

      {/* Limitations & Ethics Deep Dive */}
      <div
        className="glass-panel"
        style={{
          padding: '2.25rem',
          borderRadius: '1.5rem',
          border: '1px solid rgba(245, 158, 11, 0.3)',
          background: isDark ? 'rgba(245, 158, 11, 0.04)' : 'rgba(245, 158, 11, 0.03)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1rem' }}>
          <AlertTriangle size={24} color="#F59E0B" />
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Clinical Limitations &amp; Ethical Disclosure</h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.92rem', lineHeight: 1.65, color: 'var(--text-secondary)' }}>
          <p>
            <strong>Why Accuracy Alone Is Misleading:</strong> A naive DummyClassifier predicting &quot;no stroke&quot; for everyone achieves 95.11% accuracy with 0.00% recall. High-sensitivity screening intentionally trades precision to capture at-risk individuals.
          </p>
          <p>
            <strong>Non-Diagnostic Status:</strong> NeuroGuard is an educational, screening-assistance platform. It does not replace formal medical examinations or brain neuroimaging (CT/MRI).
          </p>
        </div>
      </div>
    </div>
  );
}
