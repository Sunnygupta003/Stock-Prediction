/**
 * NeuroGuard — Dashboard Layout Shell
 * Sidebar + TopBar wrapper for authenticated pages.
 */

import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../context/I18nContext';
import {
  Activity,
  LayoutDashboard,
  FileText,
  UserCircle,
  Bell,
  Sun,
  Moon,
  Globe,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  ClipboardPlus,
  Copy,
  Check
} from 'lucide-react';
import '../styles/dashboard.css';

const navLinks = [
  { to: '/patient/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/patient/assessment', icon: ClipboardPlus, label: 'New Assessment' },
  { to: '/patient/reports', icon: FileText, label: 'My Reports' },
  { to: '/patient/profile', icon: UserCircle, label: 'Profile' },
];

export default function DashboardLayout({ children, pageTitle = '' }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { lang, toggleLang } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const isActive = (path) => location.pathname === path;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleCopyId = () => {
    if (user?.code) {
      navigator.clipboard.writeText(user.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  };

  return (
    <div className="dashboard-shell">
      <div
        className={`sidebar-overlay ${mobileOpen ? 'visible' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`dashboard-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-logo">
            <Activity size={20} color="#FFFFFF" />
          </div>
          <div className="sidebar-brand-text">
            <h2>Neuro<span>Guard</span></h2>
            <p>Stroke Risk Assessment</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Navigation</div>
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`sidebar-link ${isActive(link.to) ? 'active' : ''}`}
            >
              <link.icon className="sidebar-link-icon" />
              <span className="sidebar-label">{link.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            className="sidebar-link"
            onClick={handleLogout}
            style={{ color: 'var(--rose-bright)' }}
          >
            <LogOut className="sidebar-link-icon" />
            <span className="sidebar-label">Sign Out</span>
          </button>
          <button
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            <span className="sidebar-label">{collapsed ? '' : 'Collapse'}</span>
          </button>
        </div>
      </aside>

      <div className={`dashboard-main ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button
              className="topbar-hamburger"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle sidebar"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <span className="topbar-page-title">{pageTitle}</span>
          </div>

          <div className="topbar-right">
            {user?.code && (
              <button className="topbar-id-chip" onClick={handleCopyId} title="Copy your ID">
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {user.code}
              </button>
            )}

            <button
              className="topbar-icon-btn"
              onClick={toggleTheme}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              className="topbar-icon-btn"
              onClick={toggleLang}
              title={lang === 'en' ? 'Switch to Hindi' : 'Switch to English'}
            >
              <Globe size={16} />
            </button>

            <button className="topbar-icon-btn" onClick={() => navigate('/patient/dashboard')} aria-label="Dashboard">
              <Bell size={16} />
            </button>

            <div className="topbar-avatar" onClick={() => navigate('/patient/profile')}>
              {user?.avatar && !user.avatar.includes('unsplash') ? (
                <img src={user.avatar} alt={user?.name} onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling && (e.target.nextSibling.style.display = 'flex'); }} />
              ) : null}
              <span style={{ display: user?.avatar && !user.avatar.includes('unsplash') ? 'none' : 'flex' }}>
                {getInitials(user?.name)}
              </span>
            </div>
          </div>
        </header>

        <div className="dashboard-body">
          {children}
        </div>
      </div>
    </div>
  );
}
