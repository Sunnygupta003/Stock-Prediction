import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { assessmentAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import RiskBadge from '../components/RiskBadge';
import {
  History,
  Calendar,
  FileText,
  Search,
  Filter,
  Plus,
  Trash2,
  GitCompare,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  X,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

export default function HistoryPage() {
  const { isDark } = useTheme();
  const { addToast } = useToast();

  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRisk, setFilterRisk] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Comparison State
  const [selectedForCompare, setSelectedForCompare] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  // Deletion State
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchHistory = async () => {
    try {
      const res = await assessmentAPI.getHistory();
      if (res.data?.success) {
        setAssessments(res.data.data.assessments || []);
      }
    } catch (err) {
      console.error('Failed to load assessment history:', err);
      addToast({ title: 'Error', message: 'Could not fetch history list.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await assessmentAPI.delete(deleteId);
      setAssessments((prev) => prev.filter((a) => a.id !== deleteId && a.assessment_id !== deleteId));
      setSelectedForCompare((prev) => prev.filter((id) => id !== deleteId));
      setDeleteId(null);
      addToast({ title: 'Assessment Deleted', message: 'Record removed successfully.', type: 'success' });
    } catch (err) {
      addToast({ title: 'Delete Failed', message: err.response?.data?.message || 'Could not delete.', type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelectForCompare = (item) => {
    const itemId = item.id || item.assessment_id;
    if (selectedForCompare.some((x) => (x.id || x.assessment_id) === itemId)) {
      setSelectedForCompare((prev) => prev.filter((x) => (x.id || x.assessment_id) !== itemId));
    } else {
      if (selectedForCompare.length >= 2) {
        addToast({ title: 'Max 2 Assessments', message: 'You can compare two assessments at a time.', type: 'info' });
        return;
      }
      setSelectedForCompare((prev) => [...prev, item]);
    }
  };

  // Filter & Sort
  const filtered = assessments
    .filter((item) => {
      if (filterRisk !== 'all' && !item.risk_category?.toLowerCase().includes(filterRisk.toLowerCase())) {
        return false;
      }
      if (search) {
        const q = search.toLowerCase();
        const dateStr = new Date(item.created_at).toLocaleDateString().toLowerCase();
        const riskStr = item.risk_category?.toLowerCase() || '';
        const notesStr = item.assessment?.notes?.toLowerCase() || '';
        return dateStr.includes(q) || riskStr.includes(q) || notesStr.includes(q);
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.created_at) - new Date(a.created_at);
      if (sortBy === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
      if (sortBy === 'highestRisk') return b.probability - a.probability;
      if (sortBy === 'lowestRisk') return a.probability - b.probability;
      return 0;
    });

  // Pagination
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const currentItems = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span className="badge badge-cyan" style={{ marginBottom: '0.4rem' }}>Longitudinal Tracking</span>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>Assessment History</h1>
          <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.92rem' }}>
            Historical record of all evaluated patient submissions, predictions, and clinical factors.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {selectedForCompare.length === 2 && (
            <button
              onClick={() => setShowCompareModal(true)}
              className="btn btn-primary"
              style={{ padding: '0.75rem 1.25rem', background: 'linear-gradient(135deg, #10B981, #0EA5E9)' }}
            >
              <GitCompare size={16} />
              <span>Compare Selected (2)</span>
            </button>
          )}

          <Link to="/assessment" className="btn btn-primary">
            <Plus size={16} />
            <span>New Assessment</span>
          </Link>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        className="glass-panel"
        style={{
          padding: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem'
        }}
      >
        {/* Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: '240px' }}>
          <Search size={18} color="#64748B" />
          <input
            type="text"
            className="form-input"
            placeholder="Search by date, risk category, notes..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
            style={{ padding: '0.6rem 0.9rem' }}
          />
        </div>

        {/* Filter Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Filter size={16} color="#64748B" />
            <select
              value={filterRisk}
              onChange={(e) => { setFilterRisk(e.target.value); setCurrentPage(1); }}
              className="form-select"
              style={{ width: 'auto', padding: '0.6rem 0.85rem', fontSize: '0.85rem' }}
            >
              <option value="all">All Risk Categories</option>
              <option value="lower">Lower Risk</option>
              <option value="moderate">Moderate Risk</option>
              <option value="higher">Higher Risk</option>
            </select>
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="form-select"
            style={{ width: 'auto', padding: '0.6rem 0.85rem', fontSize: '0.85rem' }}
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="highestRisk">Sort: Highest Risk</option>
            <option value="lowestRisk">Sort: Lowest Risk</option>
          </select>
        </div>
      </div>

      {/* Table & Cards */}
      <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: '1.25rem' }}>
        {loading ? (
          <div style={{ padding: '4rem', textAlign: 'center', color: '#64748B' }}>
            Loading assessments...
          </div>
        ) : currentItems.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.22)'}` }}>
                  <th style={{ padding: '0.75rem 0.5rem', width: '38px' }}>Compare</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600 }}>Date</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600 }}>Risk Score</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600 }}>Category</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600 }}>Glucose</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600 }}>BMI</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600 }}>Notes / Context</th>
                  <th style={{ padding: '0.75rem 1rem', color: '#64748B', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.map((item) => {
                  const itemId = item.id || item.assessment_id;
                  const isSelected = selectedForCompare.some((x) => (x.id || x.assessment_id) === itemId);

                  return (
                    <tr
                      key={itemId}
                      style={{
                        borderBottom: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(148, 163, 184, 0.15)'}`,
                        background: isSelected ? 'rgba(14, 165, 233, 0.08)' : 'transparent',
                        transition: 'background 0.2s'
                      }}
                    >
                      <td style={{ padding: '0.9rem 0.5rem', textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectForCompare(item)}
                          style={{ accentColor: '#0EA5E9', cursor: 'pointer', width: '16px', height: '16px' }}
                        />
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 500 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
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
                      <td style={{ padding: '0.9rem 1rem' }}>
                        {item.assessment?.avg_glucose_level ? `${item.assessment.avg_glucose_level} mg/dL` : '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        {item.assessment?.bmi || '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#94A3B8', fontSize: '0.84rem' }}>
                        {item.assessment?.notes || '—'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem' }}>
                          <Link
                            to={`/assessment/${itemId}`}
                            className="btn btn-outline"
                            style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                          >
                            <FileText size={14} />
                            <span>Report</span>
                          </Link>
                          <button
                            onClick={() => setDeleteId(itemId)}
                            title="Delete assessment"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#FB7185',
                              cursor: 'pointer',
                              padding: '0.4rem',
                              display: 'flex',
                              alignItems: 'center',
                              borderRadius: '0.4rem'
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>
            No assessments match your filter query.
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1rem', borderTop: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(148, 163, 184, 0.2)'}` }}>
            <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filtered.length)} of {filtered.length} entries
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
              >
                Previous
              </button>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* COMPARE SIDE-BY-SIDE MODAL */}
      {showCompareModal && selectedForCompare.length === 2 && (
        <div className="modal-overlay" onClick={() => setShowCompareModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '780px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <GitCompare size={22} color="#38BDF8" />
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Side-by-Side Assessment Comparison</h3>
              </div>
              <button onClick={() => setShowCompareModal(false)} style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {/* Comparison Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '1rem', fontSize: '0.88rem' }}>
              {/* Header row */}
              <div style={{ fontWeight: 700, color: '#64748B', paddingBottom: '0.5rem' }}>Metric</div>
              <div style={{ fontWeight: 700, color: '#38BDF8', paddingBottom: '0.5rem' }}>
                Assessment A ({new Date(selectedForCompare[0].created_at).toLocaleDateString()})
              </div>
              <div style={{ fontWeight: 700, color: '#818CF8', paddingBottom: '0.5rem' }}>
                Assessment B ({new Date(selectedForCompare[1].created_at).toLocaleDateString()})
              </div>

              {/* Risk Score */}
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)', fontWeight: 600 }}>Risk Score</div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)', fontWeight: 800, fontSize: '1.1rem' }}>
                {(selectedForCompare[0].probability * 100).toFixed(1)}%
              </div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)', fontWeight: 800, fontSize: '1.1rem' }}>
                {(selectedForCompare[1].probability * 100).toFixed(1)}%
              </div>

              {/* Category */}
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)', fontWeight: 600 }}>Category</div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)' }}><RiskBadge category={selectedForCompare[0].risk_category} /></div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)' }}><RiskBadge category={selectedForCompare[1].risk_category} /></div>

              {/* Glucose */}
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)', fontWeight: 600 }}>Avg Glucose</div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)' }}>{selectedForCompare[0].assessment?.avg_glucose_level} mg/dL</div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)' }}>{selectedForCompare[1].assessment?.avg_glucose_level} mg/dL</div>

              {/* BMI */}
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)', fontWeight: 600 }}>BMI</div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)' }}>{selectedForCompare[0].assessment?.bmi} kg/m²</div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)' }}>{selectedForCompare[1].assessment?.bmi} kg/m²</div>

              {/* Hypertension */}
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)', fontWeight: 600 }}>Hypertension</div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)' }}>{selectedForCompare[0].assessment?.hypertension === 1 ? 'Positive' : 'No'}</div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)' }}>{selectedForCompare[1].assessment?.hypertension === 1 ? 'Positive' : 'No'}</div>

              {/* Smoking */}
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)', fontWeight: 600 }}>Smoking Status</div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)' }}>{selectedForCompare[0].assessment?.smoking_status}</div>
              <div style={{ padding: '0.6rem 0', borderTop: '1px solid rgba(148, 163, 184, 0.15)' }}>{selectedForCompare[1].assessment?.smoking_status}</div>
            </div>

            <button onClick={() => setShowCompareModal(false)} className="btn btn-secondary" style={{ width: '100%', marginTop: '2rem' }}>
              Close Comparison
            </button>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {deleteId && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px', textAlign: 'center' }}>
            <Trash2 size={36} color="#FB7185" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem' }}>Delete Assessment?</h3>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.9rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
              This will permanently remove this assessment and prediction from your local Excel database.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={() => setDeleteId(null)} className="btn btn-secondary" style={{ flex: 1 }}>
                Cancel
              </button>
              <button onClick={handleDelete} disabled={deleting} className="btn btn-danger" style={{ flex: 1 }}>
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
