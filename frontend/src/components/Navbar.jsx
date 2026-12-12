import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../context/I18nContext';
import { notificationAPI } from '../services/api';
import { 
  Activity, 
  Sun, 
  Moon, 
  Globe, 
  Menu, 
  X, 
  User, 
  LogOut, 
  BrainCircuit, 
  Sparkles,
  ChevronDown,
  Bell,
  Check,
  CheckCheck,
  Clock,
  Eye,
  ShieldCheck
} from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { lang, toggleLang, t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  
  // Notification Bell State
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  // Poll notifications every 30 seconds
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchUnread = async () => {
      try {
        const res = await notificationAPI.getUnreadCount();
        if (res.data?.success) {
          setUnreadCount(res.data.unread_count || 0);
        }
      } catch (err) {
        // silent polling error
      }
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [isAuthenticated, user?.id]);

  const toggleNotifDropdown = async () => {
    const nextState = !notifDropdownOpen;
    setNotifDropdownOpen(nextState);
    if (nextState) {
      setUserDropdownOpen(false);
      setLoadingNotifs(true);
      try {
        const res = await notificationAPI.getAll();
        if (res.data?.success) {
          setNotifications(res.data.data || []);
        }
      } catch (err) {
        console.warn('Could not load notifications:', err);
      } finally {
        setLoadingNotifs(false);
      }
    }
  };

  const handleMarkAsRead = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await notificationAPI.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.warn('Error marking notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.warn('Error marking all notifications as read:', err);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.read) {
      await handleMarkAsRead(notif.id);
    }
    setNotifDropdownOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate('/');
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <nav
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: isDark ? 'rgba(6, 9, 17, 0.78)' : 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        borderBottom: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.22)'}`,
        transition: 'all 0.3s ease'
      }}
    >
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '0.85rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        {/* Brand Logo */}
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            textDecoration: 'none'
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '0.75rem',
              background: 'linear-gradient(135deg, #0EA5E9 0%, #6366F1 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(14, 165, 233, 0.35)'
            }}
          >
            <Activity size={22} color="#FFFFFF" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: isDark ? '#F8FAFC' : '#0F172A'
                }}
              >
                Neuro<span style={{ color: '#38BDF8' }}>Guard</span>
              </span>
              <span
                style={{
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  padding: '0.15rem 0.45rem',
                  borderRadius: '9999px',
                  background: 'rgba(56, 189, 248, 0.12)',
                  color: '#38BDF8',
                  border: '1px solid rgba(56, 189, 248, 0.25)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em'
                }}
              >
                Clinical AI
              </span>
            </div>
            <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500, lineHeight: 1 }}>
              Stroke Risk Assessment
            </div>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <div
          className="desktop-nav-links"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1.75rem'
          }}
        >
          <Link
            to="/"
            style={{
              fontSize: '0.92rem',
              fontWeight: 500,
              color: isActive('/') ? '#38BDF8' : isDark ? '#94A3B8' : '#475569',
              transition: 'color 0.2s ease'
            }}
          >
            {t('home')}
          </Link>
          <a
            href="/#how-it-works"
            style={{
              fontSize: '0.92rem',
              fontWeight: 500,
              color: isDark ? '#94A3B8' : '#475569',
              transition: 'color 0.2s ease'
            }}
          >
            {t('nav.howItWorks', 'How It Works')}
          </a>
          <a
            href="/#for-patients"
            style={{
              fontSize: '0.92rem',
              fontWeight: 500,
              color: isDark ? '#94A3B8' : '#475569',
              transition: 'color 0.2s ease'
            }}
          >
            {t('nav.forPatients', 'For Patients')}
          </a>
          <a
            href="/#faq"
            style={{
              fontSize: '0.92rem',
              fontWeight: 500,
              color: isDark ? '#94A3B8' : '#475569',
              transition: 'color 0.2s ease'
            }}
          >
            {t('nav.faq', 'FAQ')}
          </a>
          <Link
            to="/model-info"
            style={{
              fontSize: '0.92rem',
              fontWeight: 500,
              color: isActive('/model-info') ? '#38BDF8' : isDark ? '#94A3B8' : '#475569',
              transition: 'color 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <BrainCircuit size={16} />
            {t('modelTransparency')}
          </Link>
          {isAuthenticated && (
            <Link
              to="/patient/dashboard"
              style={{
                fontSize: '0.92rem',
                fontWeight: 600,
                color: '#38BDF8',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                transition: 'color 0.2s ease'
              }}
            >
              {t('dashboard')}
            </Link>
          )}
        </div>

        {/* Action Controls & Utilities */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          {/* Language Toggle (EN / Hindi) */}
          <button
            onClick={toggleLang}
            title={lang === 'en' ? 'Switch to Hindi (हिन्दी)' : 'Switch to English'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.45rem 0.75rem',
              borderRadius: '0.6rem',
              background: isDark ? 'rgba(30, 41, 59, 0.6)' : 'rgba(241, 245, 249, 0.9)',
              border: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.3)'}`,
              color: isDark ? '#E2E8F0' : '#1E293B',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            <Globe size={14} color="#38BDF8" />
            <span>{lang.toUpperCase()}</span>
          </button>

          {/* Theme Toggle (Dark / Light) */}
          <button
            onClick={toggleTheme}
            title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              borderRadius: '0.6rem',
              background: isDark ? 'rgba(30, 41, 59, 0.6)' : 'rgba(241, 245, 249, 0.9)',
              border: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.3)'}`,
              color: isDark ? '#F59E0B' : '#0EA5E9',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {/* Notification Bell (Both Roles) */}
          {isAuthenticated && (
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                id="notification-bell-btn"
                onClick={toggleNotifDropdown}
                title="Notifications"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '36px',
                  height: '36px',
                  borderRadius: '0.6rem',
                  background: notifDropdownOpen
                    ? (isDark ? 'rgba(56, 189, 248, 0.2)' : 'rgba(14, 165, 233, 0.15)')
                    : (isDark ? 'rgba(30, 41, 59, 0.6)' : 'rgba(241, 245, 249, 0.9)'),
                  border: `1px solid ${notifDropdownOpen ? 'rgba(56, 189, 248, 0.4)' : (isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.3)')}`,
                  color: notifDropdownOpen ? '#38BDF8' : (isDark ? '#E2E8F0' : '#1E293B'),
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'all 0.2s ease'
                }}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span
                    id="notification-badge"
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-4px',
                      background: 'linear-gradient(135deg, #EF4444, #DC2626)',
                      color: '#FFF',
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      minWidth: '18px',
                      height: '18px',
                      borderRadius: '9999px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 4px',
                      boxShadow: '0 2px 6px rgba(239, 68, 68, 0.5)',
                      border: '2px solid var(--bg-surface, #0A0F1D)'
                    }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown List */}
              {notifDropdownOpen && (
                <div
                  id="notification-dropdown"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    right: 0,
                    width: '360px',
                    maxWidth: '90vw',
                    maxHeight: '480px',
                    background: isDark ? 'rgba(15, 23, 42, 0.98)' : '#FFFFFF',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    border: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(148, 163, 184, 0.3)'}`,
                    borderRadius: '1rem',
                    boxShadow: '0 15px 35px rgba(0, 0, 0, 0.4)',
                    zIndex: 120,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden'
                  }}
                >
                  {/* Dropdown Header */}
                  <div
                    style={{
                      padding: '0.85rem 1rem',
                      borderBottom: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.2)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: isDark ? 'rgba(30, 41, 59, 0.3)' : '#F8FAFC'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.92rem', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            padding: '0.1rem 0.45rem',
                            borderRadius: '9999px',
                            background: 'rgba(239, 68, 68, 0.15)',
                            color: '#EF4444'
                          }}
                        >
                          {unreadCount} new
                        </span>
                      )}
                    </div>

                    {unreadCount > 0 && (
                      <button
                        type="button"
                        id="mark-all-read-btn"
                        onClick={handleMarkAllAsRead}
                        style={{
                          background: 'none',
                          border: 'none',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          color: '#38BDF8',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          padding: 0
                        }}
                      >
                        <CheckCheck size={14} />
                        <span>Mark all as read</span>
                      </button>
                    )}
                  </div>

                  {/* Dropdown Body */}
                  <div style={{ overflowY: 'auto', maxHeight: '380px' }}>
                    {loadingNotifs ? (
                      <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B', fontSize: '0.85rem' }}>
                        Loading notifications...
                      </div>
                    ) : notifications.length === 0 ? (
                      <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#64748B' }}>
                        <Bell size={28} style={{ opacity: 0.35, margin: '0 auto 0.5rem auto' }} />
                        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: isDark ? '#CBD5E1' : '#475569' }}>
                          No notifications
                        </div>
                        <div style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>You're all caught up!</div>
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => handleNotificationClick(notif)}
                          style={{
                            padding: '0.85rem 1rem',
                            borderBottom: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(148, 163, 184, 0.12)'}`,
                            background: notif.read
                              ? 'transparent'
                              : (isDark ? 'rgba(56, 189, 248, 0.06)' : 'rgba(14, 165, 233, 0.05)'),
                            cursor: 'pointer',
                            display: 'flex',
                            gap: '0.75rem',
                            alignItems: 'flex-start',
                            transition: 'background 0.15s ease'
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = isDark ? 'rgba(30, 41, 59, 0.5)' : '#F1F5F9')}
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.background = notif.read
                              ? 'transparent'
                              : (isDark ? 'rgba(56, 189, 248, 0.06)' : 'rgba(14, 165, 233, 0.05)'))
                          }
                        >
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              background: notif.type === 'access'
                                ? 'rgba(56, 189, 248, 0.15)'
                                : 'rgba(99, 102, 241, 0.15)',
                              color: notif.type === 'access' ? '#38BDF8' : '#818CF8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              marginTop: '0.1rem'
                            }}
                          >
                            {notif.type === 'access' ? <Eye size={16} /> : <ShieldCheck size={16} />}
                          </div>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                              <span style={{ fontWeight: notif.read ? 600 : 700, fontSize: '0.84rem', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                {notif.title || 'Notification'}
                              </span>
                              {!notif.read && (
                                <button
                                  type="button"
                                  onClick={(e) => handleMarkAsRead(notif.id, e)}
                                  title="Mark as read"
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    padding: '2px',
                                    cursor: 'pointer',
                                    color: '#64748B'
                                  }}
                                >
                                  <Check size={14} />
                                </button>
                              )}
                            </div>

                            <p style={{ margin: '0.2rem 0 0.35rem 0', fontSize: '0.8rem', color: isDark ? '#94A3B8' : '#64748B', lineHeight: 1.4 }}>
                              {notif.body || notif.message}
                            </p>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', color: '#64748B' }}>
                              <Clock size={12} />
                              <span>
                                {notif.created_at
                                  ? new Date(notif.created_at).toLocaleDateString(undefined, {
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })
                                  : 'Recently'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* User Auth Controls */}
          {isAuthenticated ? (
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  padding: '0.4rem 0.85rem',
                  borderRadius: '9999px',
                  background: isDark ? 'rgba(30, 41, 59, 0.8)' : '#F1F5F9',
                  border: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(148, 163, 184, 0.35)'}`,
                  color: isDark ? '#F8FAFC' : '#0F172A',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.88rem'
                }}
              >
                <div
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #0284C7, #6366F1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    color: '#FFF',
                    fontWeight: 700
                  }}
                >
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <span>{user?.name?.split(' ')[0] || 'Account'}</span>
                <ChevronDown size={14} color="#94A3B8" />
              </button>

              {userDropdownOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    right: 0,
                    width: '210px',
                    background: isDark ? 'rgba(15, 23, 42, 0.95)' : '#FFFFFF',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    border: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(148, 163, 184, 0.3)'}`,
                    borderRadius: '0.85rem',
                    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.35)',
                    padding: '0.5rem',
                    zIndex: 110,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.25rem'
                  }}
                >
                  <div style={{ padding: '0.5rem 0.75rem', borderBottom: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.2)'}` }}>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                      {user?.name}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem' }}>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.76rem', color: '#38BDF8' }}>
                        {user?.code}
                      </span>
                    </div>
                  </div>

                  <Link
                    to="/profile"
                    onClick={() => setUserDropdownOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '0.5rem',
                      color: isDark ? '#E2E8F0' : '#334155',
                      fontSize: '0.85rem',
                      fontWeight: 500
                    }}
                  >
                    <User size={15} color="#38BDF8" />
                    <span>{t('profile')}</span>
                  </Link>

                  <button
                    onClick={handleLogout}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '0.5rem',
                      color: '#FB7185',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 500,
                      width: '100%',
                      textAlign: 'left'
                    }}
                  >
                    <LogOut size={15} color="#FB7185" />
                    <span>{t('logout')}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <Link
                to="/patient/login"
                id="nav-patient-login-btn"
                className="btn btn-primary"
                style={{
                  padding: '0.45rem 1rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  textDecoration: 'none'
                }}
              >
                {t('nav.patientLogin', 'Sign In')}
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="mobile-menu-btn"
            style={{
              display: 'none',
              background: 'none',
              border: 'none',
              color: isDark ? '#F8FAFC' : '#0F172A',
              cursor: 'pointer',
              padding: '0.3rem'
            }}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div
          style={{
            borderTop: `1px solid ${isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.22)'}`,
            padding: '1.25rem 1.5rem',
            background: isDark ? 'rgba(10, 15, 29, 0.98)' : '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}
        >
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '1rem', fontWeight: 500, color: isDark ? '#F8FAFC' : '#0F172A' }}
          >
            {t('home')}
          </Link>
          <a
            href="/#how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '1rem', fontWeight: 500, color: isDark ? '#F8FAFC' : '#0F172A' }}
          >
            {t('nav.howItWorks', 'How It Works')}
          </a>
          <a
            href="/#for-patients"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '1rem', fontWeight: 500, color: isDark ? '#F8FAFC' : '#0F172A' }}
          >
            {t('nav.forPatients', 'For Patients')}
          </a>
          <a
            href="/#faq"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '1rem', fontWeight: 500, color: isDark ? '#F8FAFC' : '#0F172A' }}
          >
            {t('nav.faq', 'FAQ')}
          </a>
          <Link
            to="/model-info"
            onClick={() => setMobileMenuOpen(false)}
            style={{ fontSize: '1rem', fontWeight: 500, color: isDark ? '#F8FAFC' : '#0F172A' }}
          >
            {t('modelTransparency')}
          </Link>
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                style={{ fontSize: '1rem', fontWeight: 500, color: isDark ? '#F8FAFC' : '#0F172A' }}
              >
                {t('dashboard')}
              </Link>
              <Link
                to="/history"
                onClick={() => setMobileMenuOpen(false)}
                style={{ fontSize: '1rem', fontWeight: 500, color: isDark ? '#F8FAFC' : '#0F172A' }}
              >
                {t('history')}
              </Link>
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                style={{ fontSize: '1rem', fontWeight: 500, color: isDark ? '#F8FAFC' : '#0F172A' }}
              >
                {t('profile')}
              </Link>
              <button
                onClick={handleLogout}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#FB7185',
                  fontSize: '1rem',
                  fontWeight: 600,
                  textAlign: 'left',
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                {t('logout')}
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
              <Link
                to="/patient/login"
                onClick={() => setMobileMenuOpen(false)}
                className="btn btn-primary"
                style={{ width: '100%', textAlign: 'center' }}
              >
                {t('nav.patientLogin', 'Sign In')}
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Style for responsive navigation */}
      <style>{`
        @media (max-width: 860px) {
          .desktop-nav-links {
            display: none !important;
          }
          .mobile-menu-btn {
            display: block !important;
          }
        }
      `}</style>
    </nav>
  );
}
