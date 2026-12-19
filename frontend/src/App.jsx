// src/App.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import OnboardingModal from './components/OnboardingModal';
import CookieBanner from './components/CookieBanner';
import { Sentry } from './config/sentry';
import { trackPageView } from './utils/analytics';
import { getDashboardPath } from './utils/roleRedirect';
import Home from './pages/Home';
import PatientDashboard from './pages/PatientDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import AdminDashboard from './pages/AdminDashboard';
import StaffDashboard from './pages/StaffDashboard';
import Appointments from './pages/Appointments';
import DoctorList from './pages/DoctorList';
import OnlineConsultation from './pages/OnlineConsultation';
import Pharmacy from './pages/Pharmacy';
import Feedback from './pages/Feedback';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Contact from './pages/Contact';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Terms from './pages/Terms';
import NotFound from './pages/NotFound';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import { api, setUnauthorizedHandler } from './services/api';
import './index.css';

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname]);
  const [authLoading, setAuthLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState('');
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState('patient');
  const [userData, setUserData] = useState({
    name: '',
    email: '',
    phone: ''
  });
  const [backendStatus, setBackendStatus] = useState('checking');
  const [systemHealth, setSystemHealth] = useState({});

  const handleUserUpdated = (updatedUser) => {
    setUser(updatedUser);
    setUserData(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const clearAuthState = useCallback(() => {
    setIsLoggedIn(false);
    setUser(null);
    setUserRole('patient');
    setUserData({ name: '', email: '', phone: '' });
  }, []);

  // Register global 401 handler to redirect to /login with a session-expired message
  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      clearAuthState();
      setSessionMessage(msg || 'Session expired, please log in again');
      navigate('/login', { replace: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [clearAuthState, navigate]);

  const checkBackendConnection = useCallback(async () => {
    try {
      setBackendStatus('checking');
      const health = await api.healthCheck();
      const apiTest = await api.testConnection();

      setSystemHealth({
        database: health.database,
        status: health.status,
        message: apiTest.message
      });
      setBackendStatus(health.status === 'OK' ? 'connected' : 'disconnected');
    } catch (error) {
      console.error('Backend connection failed:', error);
      setBackendStatus('disconnected');
      setSystemHealth({
        database: 'Disconnected',
        status: 'Error',
        message: 'Backend unavailable'
      });
    }
  }, []);

  useEffect(() => {
    checkBackendConnection();
  }, [checkBackendConnection]);

  useEffect(() => {
    const checkExistingAuth = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const result = await api.getCurrentUser();
        if (result.success && result.user) {
          setIsLoggedIn(true);
          setUser(result.user);
          setUserRole(result.user.userType);
          setUserData(result.user);
          setSessionMessage('');
        } else {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          clearAuthState();
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        clearAuthState();
      } finally {
        setAuthLoading(false);
      }
    };

    checkExistingAuth();
  }, [clearAuthState]);

  const handleLogout = async () => {
    await api.logout();
    clearAuthState();
    setSessionMessage('');
    navigate('/login', { replace: true });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Checking your session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-gradient-to-br from-green-50 to-cyan-50 custom-cursor">
      <Header
        isLoggedIn={isLoggedIn}
        setIsLoggedIn={setIsLoggedIn}
        user={user}
        setUser={setUser}
        userRole={userRole}
        setUserRole={setUserRole}
        onLogout={handleLogout}
        backendStatus={backendStatus}
      />

      {isLoggedIn && user && !user.onboardingCompleted && (
        <OnboardingModal user={user} onComplete={handleUserUpdated} />
      )}

      <main className="flex-grow">
        <Routes>
          {/* Public Routes */}
          <Route
            path="/"
            element={<Home backendStatus={backendStatus} systemHealth={systemHealth} />}
          />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route
            path="/login"
            element={
              !isLoggedIn ? (
                <Login
                  setIsLoggedIn={setIsLoggedIn}
                  setUser={setUser}
                  setUserRole={setUserRole}
                  setUserData={setUserData}
                  sessionMessage={sessionMessage}
                  clearSessionMessage={() => setSessionMessage('')}
                />
              ) : (
                <Navigate to={getDashboardPath(userRole)} replace />
              )
            }
          />
          <Route
            path="/signup"
            element={
              !isLoggedIn ? (
                <Signup
                  setIsLoggedIn={setIsLoggedIn}
                  setUser={setUser}
                  setUserRole={setUserRole}
                  setUserData={setUserData}
                />
              ) : (
                <Navigate to={getDashboardPath(userRole)} replace />
              )
            }
          />

          {/* Role-Specific Protected Routes */}
          <Route
            path="/patient-dashboard"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} userRole={userRole} allowedRoles={['patient']}>
                <PatientDashboard
                  user={user}
                  userData={userData}
                  onLogout={handleLogout}
                  backendStatus={backendStatus}
                  systemHealth={systemHealth}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor-dashboard"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} userRole={userRole} allowedRoles={['doctor']}>
                <DoctorDashboard
                  user={user}
                  userData={userData}
                  onLogout={handleLogout}
                  backendStatus={backendStatus}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff-dashboard"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} userRole={userRole} allowedRoles={['staff']}>
                <StaffDashboard
                  user={user}
                  userData={userData}
                  onLogout={handleLogout}
                  backendStatus={backendStatus}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-dashboard"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} userRole={userRole} allowedRoles={['admin']}>
                <AdminDashboard
                  user={user}
                  userData={userData}
                  onLogout={handleLogout}
                  backendStatus={backendStatus}
                  systemHealth={systemHealth}
                />
              </ProtectedRoute>
            }
          />

          {/* General Protected Routes */}
          <Route
            path="/appointments"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} userRole={userRole}>
                <Appointments
                  user={user}
                  userRole={userRole}
                  userData={userData}
                  backendStatus={backendStatus}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctors"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} userRole={userRole}>
                <DoctorList backendStatus={backendStatus} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/consultation"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} userRole={userRole}>
                <OnlineConsultation
                  user={user}
                  userRole={userRole}
                  backendStatus={backendStatus}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pharmacy"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} userRole={userRole}>
                <Pharmacy backendStatus={backendStatus} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/feedback"
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} userRole={userRole}>
                <Feedback backendStatus={backendStatus} />
              </ProtectedRoute>
            }
          />

          {/* Redirect based on login status */}
          <Route
            path="/dashboard"
            element={
              isLoggedIn ? (
                <Navigate to={getDashboardPath(userRole)} replace />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          {/* Custom 404 Page */}
          <Route
            path="*"
            element={<NotFound isLoggedIn={isLoggedIn} userRole={userRole} />}
          />
        </Routes>
      </main>

      <Footer />
      <CookieBanner />
    </div>
  );
}

const SentryFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
    <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Something went wrong</h1>
      <p className="text-gray-600 text-sm">
        An unexpected error occurred. Please refresh the page to continue.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-[44px] px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
      >
        Reload Page
      </button>
    </div>
  </div>
);

function App() {
  return (
    <Sentry.ErrorBoundary fallback={<SentryFallback />}>
      <Router>
        <AppContent />
      </Router>
    </Sentry.ErrorBoundary>
  );
}

export default App;
