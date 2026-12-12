import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { userAPI, assessmentAPI } from '../services/api';
import {
  User,
  Mail,
  Lock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Save,
  KeyRound,
  Trash2,
  ShieldAlert,
  Sparkles,
  Layers
} from 'lucide-react';

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: '',
    gender: 'Other',
    age: '',
    avatar: ''
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  });

  const [stats, setStats] = useState({ totalAssessments: 0 });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    const loadProfileData = async () => {
      try {
        const [profileRes, statsRes] = await Promise.all([
          userAPI.getProfile(),
          assessmentAPI.getStats().catch(() => ({ data: { data: { totalAssessments: 0 } } }))
        ]);

        if (profileRes.data?.success && profileRes.data?.data) {
          const { user: u, profile: p } = profileRes.data.data;
          setProfile({
            name: u.name || '',
            gender: p?.gender || 'Other',
            age: p?.age || '',
            avatar: u.avatar || ''
          });
        }
        if (statsRes.data?.data) {
          setStats(statsRes.data.data);
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
      } finally {
        setLoading(false);
      }
    };

    loadProfileData();
  }, []);

  // Update Profile details
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await userAPI.updateProfile({
        name: profile.name,
        gender: profile.gender,
        age: profile.age ? parseFloat(profile.age) : undefined,
        avatar: profile.avatar
      });

      if (res.data?.success) {
        updateUser({ name: profile.name, avatar: profile.avatar });
        addToast({ title: 'Profile Updated', message: 'Personal details saved successfully.', type: 'success' });
      }
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.response?.data?.message || 'Could not update profile.', type: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  // Change Password
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword.length < 8) {
      addToast({ title: 'Short Password', message: 'New password must be at least 8 characters.', type: 'warning' });
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmNewPassword) {
      addToast({ title: 'Mismatch', message: 'New passwords do not match.', type: 'warning' });
      return;
    }

    setChangingPassword(true);
    try {
      await userAPI.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      setPasswordData({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      addToast({ title: 'Password Changed', message: 'Your password was updated successfully.', type: 'success' });
    } catch (err) {
      addToast({ title: 'Failed', message: err.response?.data?.message || 'Current password incorrect.', type: 'error' });
    } finally {
      setChangingPassword(false);
    }
  };

  // Delete Account
  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await userAPI.deleteAccount();
      addToast({ title: 'Account Deleted', message: 'Your user profile and assessments were deleted.', type: 'info' });
      logout();
      navigate('/');
    } catch (err) {
      addToast({ title: 'Error', message: err.response?.data?.message || 'Could not delete account.', type: 'error' });
      setDeletingAccount(false);
      setShowDeleteModal(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '5rem', color: '#64748B' }}>
        Loading patient profile...
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '780px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Profile Header */}
      <div className="glass-panel" style={{ padding: '2rem 2.5rem', borderRadius: '1.25rem', display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
        <div
          style={{
            width: '72px',
            height: '72px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #0EA5E9 0%, #6366F1 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.8rem',
            color: '#FFF',
            fontWeight: 800,
            boxShadow: '0 8px 25px rgba(14, 165, 233, 0.35)'
          }}
        >
          {profile.name ? profile.name.charAt(0).toUpperCase() : 'U'}
        </div>

        <div style={{ flex: 1, minWidth: '220px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>{profile.name || user?.name}</h1>
            <span className="badge badge-cyan">Patient</span>
          </div>
          <div style={{ fontSize: '0.88rem', color: isDark ? '#94A3B8' : '#64748B' }}>
            {user?.email}
          </div>
          <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.65rem', fontSize: '0.8rem', color: '#64748B' }}>
            <span><strong>Assessments:</strong> {stats.totalAssessments || 0}</span>
            <span><strong>Storage:</strong> Local ExcelJS</span>
          </div>
        </div>
      </div>

      {/* Personal Details Form */}
      <div className="glass-panel" style={{ padding: '2rem 2.5rem', borderRadius: '1.25rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.35rem' }}>Personal Information</h2>
        <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
          Update your default demographic parameters used during risk evaluations.
        </p>

        <form onSubmit={handleProfileSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-input"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Age (Years)</label>
              <input
                type="number"
                min="1"
                max="120"
                className="form-input"
                value={profile.age}
                onChange={(e) => setProfile({ ...profile, age: e.target.value })}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Biological Gender</label>
              <select
                className="form-select"
                value={profile.gender}
                onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="btn btn-primary"
            style={{ padding: '0.75rem 1.5rem' }}
          >
            <Save size={16} />
            <span>{savingProfile ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </form>
      </div>

      {/* Change Password Form */}
      <div className="glass-panel" style={{ padding: '2rem 2.5rem', borderRadius: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
          <KeyRound size={20} color="#818CF8" />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Change Password</h2>
        </div>
        <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
          Ensure your account uses a strong, unique password to safeguard your medical history.
        </p>

        <form onSubmit={handlePasswordSubmit}>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Enter current password"
              value={passwordData.currentPassword}
              onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Min 8 characters"
                value={passwordData.newPassword}
                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Repeat new password"
                value={passwordData.confirmNewPassword}
                onChange={(e) => setPasswordData({ ...passwordData, confirmNewPassword: e.target.value })}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={changingPassword}
            className="btn btn-secondary"
            style={{ padding: '0.75rem 1.5rem' }}
          >
            <span>{changingPassword ? 'Updating...' : 'Update Password'}</span>
          </button>
        </form>
      </div>

      {/* Danger Zone: Delete Account */}
      <div
        className="glass-panel"
        style={{
          padding: '2rem 2.5rem',
          borderRadius: '1.25rem',
          border: '1px solid rgba(244, 63, 94, 0.3)',
          background: isDark ? 'rgba(244, 63, 94, 0.05)' : 'rgba(244, 63, 94, 0.03)'
        }}
      >
        <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#FB7185', marginBottom: '0.35rem' }}>
          Danger Zone
        </h3>
        <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
          Permanently delete your user account and all recorded stroke risk assessments from the local database.
        </p>

        <button
          onClick={() => setShowDeleteModal(true)}
          className="btn btn-danger"
          style={{ padding: '0.7rem 1.4rem' }}
        >
          <Trash2 size={16} />
          <span>Delete Account</span>
        </button>
      </div>

      {/* Confirm Delete Account Modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px', textAlign: 'center' }}>
            <Trash2 size={40} color="#FB7185" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '0.5rem' }}>Permanently Delete Account?</h3>
            <p style={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.9rem', marginBottom: '1.75rem', lineHeight: 1.5 }}>
              This action cannot be undone. All your assessments, predictions, and profile records will be wiped from local storage.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={() => setShowDeleteModal(false)} className="btn btn-secondary" style={{ flex: 1 }}>
                Cancel
              </button>
              <button onClick={handleDeleteAccount} disabled={deletingAccount} className="btn btn-danger" style={{ flex: 1 }}>
                {deletingAccount ? 'Deleting...' : 'Yes, Delete My Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
