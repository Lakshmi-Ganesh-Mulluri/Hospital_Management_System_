import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { User, Stethoscope, Shield, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { authAPI } from '../services/api';
import { trackEvent } from '../utils/analytics';
import { getDashboardPath } from '../utils/roleRedirect';
import logo from '../assets/hosi.png';

const ROLE_OPTIONS = [
  { value: 'patient', label: 'Patient', icon: User },
  { value: 'doctor', label: 'Doctor', icon: Stethoscope },
  { value: 'staff', label: 'Staff', icon: Shield },
  { value: 'admin', label: 'Admin', icon: Shield },
];

const Login = ({
  setIsLoggedIn,
  setUser,
  setUserRole,
  setUserData,
  sessionMessage,
  clearSessionMessage,
}) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    userType: 'patient',
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = location.state?.message || '';

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    if (clearSessionMessage) clearSessionMessage();

    try {
      const response = await authAPI.login({
        email: formData.email,
        password: formData.password,
        userType: formData.userType,
      });

      if (response.success && response.token) {
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));

        if (setIsLoggedIn) setIsLoggedIn(true);
        if (setUser) setUser(response.user);
        if (setUserRole) setUserRole(response.user.userType);
        if (setUserData) setUserData(response.user);
        trackEvent('login');

        navigate(getDashboardPath(response.user.userType));
      } else {
        setError(response.message || 'Login failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <img src={logo} alt="MediCare+" className="h-11 w-auto" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Sign in to MediCare+</h1>
          <p className="text-sm text-slate-500">
            Access your clinical portal, appointments, and records
          </p>
        </div>

        {/* Success Message */}
        {successMessage && !error && !sessionMessage && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 text-sm text-emerald-800">
            {successMessage}
          </div>
        )}

        {/* Error / Session Expired Message */}
        {(error || sessionMessage) && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 text-sm text-red-800">
            {error || sessionMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Role Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
              Sign in as
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ROLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = formData.userType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, userType: opt.value }));
                      setError('');
                    }}
                    className={`min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                      active
                        ? 'bg-sky-50 border-sky-600 text-sky-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                disabled={loading}
                placeholder="name@hospital.com"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 disabled:bg-slate-50"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                required
                disabled={loading}
                placeholder="Enter your password"
                className="w-full pl-10 pr-11 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 disabled:bg-slate-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={loading}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                name="rememberMe"
                checked={formData.rememberMe}
                onChange={handleInputChange}
                disabled={loading}
                className="h-4 w-4 text-sky-600 border-slate-300 rounded"
              />
              <span>Remember me</span>
            </label>

            <Link to="/forgot-password" className="text-sky-600 hover:text-sky-700 font-medium">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] bg-sky-600 text-white py-2.5 px-4 rounded-lg font-semibold text-sm hover:bg-sky-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 pt-2 border-t border-slate-100">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-semibold text-sky-600 hover:text-sky-700">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
