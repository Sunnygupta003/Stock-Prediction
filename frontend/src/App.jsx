/**
 * NeuroGuard — Main Application Component & Router Setup
 * Patient-only stroke risk assessment & explainable AI platform.
 */

import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { I18nProvider } from './context/I18nContext';
import { ToastProvider } from './context/ToastContext';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DashboardLayout from './components/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import PatientLoginPage from './pages/PatientLoginPage';
import PatientRegisterPage from './pages/PatientRegisterPage';
import PatientDashboardPage from './pages/PatientDashboardPage';
import AssessmentPage from './pages/AssessmentPage';
import ResultPage from './pages/ResultPage';
import HistoryPage from './pages/HistoryPage';
import ProfilePage from './pages/ProfilePage';
import ModelInfoPage from './pages/ModelInfoPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import NotFoundPage from './pages/NotFoundPage';
import ErrorBoundary from './components/ErrorBoundary';

function RouteObserver() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);

    const titles = {
      '/': 'NeuroGuard — Clinical AI Stroke Risk Prediction & Explainability',
      '/model-info': 'Model Transparency & Performance — NeuroGuard',
      '/patient/login': 'Sign In — NeuroGuard',
      '/patient/register': 'Create Account — NeuroGuard',
      '/login': 'Sign In — NeuroGuard',
      '/register': 'Create Account — NeuroGuard',
      '/patient/dashboard': 'Health Dashboard — NeuroGuard',
      '/patient/assessment': 'Stroke Risk Assessment — NeuroGuard',
      '/patient/reports': 'Assessment History — NeuroGuard',
      '/patient/profile': 'Profile — NeuroGuard'
    };

    if (titles[pathname]) {
      document.title = titles[pathname];
    } else if (pathname.startsWith('/assessment/')) {
      document.title = 'Assessment Result & SHAP Analysis — NeuroGuard';
    }
  }, [pathname]);

  return null;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated) {
    return <Navigate to="/patient/dashboard" replace />;
  }
  return children;
}

function PublicShell({ children }) {
  return (
    <div className="app-container">
      <Navbar />
      <main className="main-content">
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}

function DashboardShell({ children, pageTitle }) {
  return (
    <DashboardLayout pageTitle={pageTitle}>
      <ErrorBoundary>
        {children}
      </ErrorBoundary>
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <ToastProvider>
            <Router>
              <RouteObserver />
              <Routes>
                {/* PUBLIC PAGES */}
                <Route path="/" element={<PublicShell><LandingPage /></PublicShell>} />
                <Route path="/model-info" element={<PublicShell><ModelInfoPage /></PublicShell>} />
                <Route path="/forgot-password" element={<PublicShell><ForgotPasswordPage /></PublicShell>} />
                <Route path="/reset-password" element={<PublicShell><ResetPasswordPage /></PublicShell>} />

                {/* AUTH PAGES */}
                <Route path="/login" element={<Navigate to="/patient/login" replace />} />
                <Route path="/register" element={<Navigate to="/patient/register" replace />} />
                <Route
                  path="/patient/login"
                  element={<PublicShell><PublicOnlyRoute><PatientLoginPage /></PublicOnlyRoute></PublicShell>}
                />
                <Route
                  path="/patient/register"
                  element={<PublicShell><PublicOnlyRoute><PatientRegisterPage /></PublicOnlyRoute></PublicShell>}
                />

                {/* AUTHENTICATED PORTAL */}
                <Route
                  path="/patient/dashboard"
                  element={<ProtectedRoute><DashboardShell pageTitle="Dashboard"><PatientDashboardPage /></DashboardShell></ProtectedRoute>}
                />
                <Route
                  path="/patient/assessment"
                  element={<ProtectedRoute><DashboardShell pageTitle="Stroke Risk Assessment"><AssessmentPage /></DashboardShell></ProtectedRoute>}
                />
                <Route
                  path="/patient/reports"
                  element={<ProtectedRoute><DashboardShell pageTitle="My Reports"><HistoryPage /></DashboardShell></ProtectedRoute>}
                />
                <Route
                  path="/patient/profile"
                  element={<ProtectedRoute><DashboardShell pageTitle="Profile"><ProfilePage /></DashboardShell></ProtectedRoute>}
                />

                {/* CONVENIENCE ALIASES */}
                <Route path="/dashboard" element={<Navigate to="/patient/dashboard" replace />} />
                <Route
                  path="/assessment"
                  element={<ProtectedRoute><DashboardShell pageTitle="Assessment"><AssessmentPage /></DashboardShell></ProtectedRoute>}
                />
                <Route
                  path="/assessment/:id"
                  element={<ProtectedRoute><DashboardShell pageTitle="Assessment Result"><ResultPage /></DashboardShell></ProtectedRoute>}
                />
                <Route
                  path="/history"
                  element={<ProtectedRoute><DashboardShell pageTitle="History"><HistoryPage /></DashboardShell></ProtectedRoute>}
                />
                <Route
                  path="/profile"
                  element={<ProtectedRoute><DashboardShell pageTitle="Profile"><ProfilePage /></DashboardShell></ProtectedRoute>}
                />

                {/* Fallback Custom 404 */}
                <Route path="*" element={<PublicShell><NotFoundPage /></PublicShell>} />
              </Routes>
            </Router>
          </ToastProvider>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
