'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { UserRole } from '@/types';
import FaIcon from './FaIcon';
import BoundedSelect from './BoundedSelect';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
}

export default function AuthModal({ isOpen, onClose, initialMode = 'login' }: AuthModalProps) {
  const router = useRouter();
  const { currentUser, switchRole, loginWithCredentials, loginWithGoogle, registerUser } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'recover'>(initialMode);

  // Password recovery fields
  const [recoverStep, setRecoverStep] = useState<'request' | 'verify'>('request');
  const [recoverIdentifier, setRecoverIdentifier] = useState('');
  const [recoverCode, setRecoverCode] = useState('');
  const [recoverNewPassword, setRecoverNewPassword] = useState('');
  const [showRecoverPassword, setShowRecoverPassword] = useState(false);
  const [recoverSuccess, setRecoverSuccess] = useState('');
  
  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register fields (3-step wizard to keep mobile view spacious and uncluttered)
  const [registerStep, setRegisterStep] = useState<1 | 2 | 3>(1);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('student');
  const [university, setUniversity] = useState('Makerere University');
  const [course, setCourse] = useState('');
  const [operatingArea, setOperatingArea] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('1 – 2 years');

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setRegisterStep(1);
      setRecoverStep('request');
      setRecoverSuccess('');
      setError('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await loginWithCredentials(loginIdentifier, loginPassword);
    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || 'Login failed. Please check your credentials.');
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    const res = await loginWithGoogle();
    setGoogleLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || 'Google sign-in failed');
    }
  };

  const handleNextRegisterStep = () => {
    setError('');
    if (registerStep === 1) {
      if (!regName.trim()) {
        setError('Please enter your full name to continue');
        return;
      }
      setRegisterStep(2);
      return;
    }
    if (registerStep === 2) {
      if (!regEmail.trim() || !regEmail.includes('@') || !regEmail.includes('.')) {
        setError('Please enter a valid email address for notifications and account access');
        return;
      }
      if (role !== 'student' && (!regPhone.trim() || regPhone.replace(/\D/g, '').length < 9)) {
        setError('Please enter your active WhatsApp phone number so clients and Admin can reach you');
        return;
      }
      if (!regPassword.trim() || regPassword.trim().length < 6) {
        setError('Please create a password of at least 6 characters');
        return;
      }
      setRegisterStep(3);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (registerStep < 3) {
      handleNextRegisterStep();
      return;
    }
    if (!regName.trim()) {
      setError('Please provide your full name');
      setRegisterStep(1);
      return;
    }
    if (!regEmail.trim() || !regEmail.includes('@') || !regEmail.includes('.')) {
      setError('Please enter a valid email address');
      setRegisterStep(2);
      return;
    }
    if (role !== 'student' && !operatingArea.trim()) {
      setError('Please enter your operating area or neighborhood');
      return;
    }

    setError('');
    setLoading(true);

    const res = await registerUser({
      name: regName.trim(),
      email: regEmail.trim(),
      phone: regPhone.trim() || undefined,
      phoneOrEmail: regEmail.trim(),
      password: regPassword,
      role,
      university: university,
      course: role === 'student' ? course : experienceLevel,
      businessName: role !== 'student' ? operatingArea.trim() || undefined : undefined,
    });

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || 'Registration failed');
    }
  };

  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setRecoverSuccess('');
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: recoverIdentifier }),
      });
      const data = await res.json();
      if (data.success) {
        setRecoverSuccess(data.message || 'Recovery code sent to your email.');
        setRecoverStep('verify');
      } else {
        setError(data.error || 'Could not send recovery code.');
      }
    } catch (err: any) {
      setError(err?.message || 'Network error while requesting recovery code.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setRecoverSuccess('');
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: recoverIdentifier,
          code: recoverCode,
          newPassword: recoverNewPassword,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setLoginIdentifier(recoverIdentifier);
        setLoginPassword('');
        setRecoverCode('');
        setRecoverNewPassword('');
        setRecoverStep('request');
        setMode('login');
        setRecoverSuccess(data.message || 'Password updated! Sign in with your new password.');
      } else {
        setError(data.error || 'Could not reset password.');
      }
    } catch (err: any) {
      setError(err?.message || 'Network error while resetting password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickRoleLogin = (targetRole: 'student' | 'broker' | 'custodian') => {
    setError('');
    switchRole(targetRole);
    onClose();
    if (targetRole === 'student') {
      router.push('/');
    } else {
      router.push('/seller');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center py-6 sm:py-8 animate-in fade-in">
      <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 flex flex-col font-sans max-h-[90vh] my-auto overflow-hidden">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-[#0f3a98] hover:bg-[#0a2666] text-white flex items-center justify-center transition shadow-sm"
          aria-label="Close dialog"
        >
          <FaIcon icon="fa-solid fa-xmark" className="text-xs text-white" />
        </button>

        {/* Top Header with Hostel Connect Logo & Switcher */}
        <div className="pt-6 pb-3 px-6 sm:px-8 text-center bg-white border-b border-slate-100 shrink-0">
          <div className="flex justify-center mb-2.5">
            <img
              src="/logo.png"
              alt="Hostel Connect"
              className="h-10 sm:h-11 w-auto object-contain"
            />
          </div>
          <h3 className="text-lg sm:text-xl font-medium text-[#0f3a98] tracking-tight">
            {mode === 'login' ? 'Welcome Back' : mode === 'recover' ? 'Recover Account' : 'Create an Account'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 font-normal max-w-xs mx-auto">
            {mode === 'login'
              ? 'Sign in to access verified student accommodations'
              : mode === 'recover'
                ? 'Reset your password using a 6-digit email recovery code'
                : 'Join as a Student, Custodian, or Broker in Uganda'}
          </p>

          {/* Mode Tabs (Sign In / Register) */}
          <div className="flex rounded-xl bg-slate-100 p-1 mt-3">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all ${
                mode === 'login'
                  ? 'bg-[#0f3a98] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setRegisterStep(1); setError(''); }}
              className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all ${
                mode === 'register'
                  ? 'bg-[#0f3a98] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <div className="px-6 sm:px-8 py-5 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2 animate-in fade-in">
              <FaIcon icon="fa-solid fa-triangle-exclamation" className="shrink-0 text-sm" />
              <span>{error}</span>
            </div>
          )}

          {/* ================= LOGIN MODE ================= */}
          {mode === 'login' ? (
            <div className="space-y-4">
              {/* 3 Quick Demo Account Login Buttons (Student / Broker / Custodian) */}
              <div className="p-3 rounded-2xl bg-[#e8effc]/70 border border-blue-200/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#0f3a98] flex items-center gap-1.5">
                    <FaIcon icon="fa-solid fa-bolt" className="text-[10px] text-[#ffbe00]" />
                    <span>Instant Role Login (Demo)</span>
                  </span>
                  <span className="text-[10px] text-[#0f3a98]/70 font-medium">1-Click Switch</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickRoleLogin('student')}
                    className={`p-2.5 rounded-xl border text-center flex flex-col items-center gap-1 transition-all shadow-2xs ${
                      currentUser?.role === 'student'
                        ? 'bg-[#0f3a98] border-[#0f3a98] text-white ring-2 ring-[#ffbe00]'
                        : 'bg-white border-blue-200 hover:border-[#0f3a98] text-[#0f3a98]'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      currentUser?.role === 'student' ? 'bg-white/15 text-[#ffbe00]' : 'bg-[#e8effc] text-[#0f3a98]'
                    }`}>
                      <FaIcon icon="fa-solid fa-graduation-cap" className="text-sm" />
                    </div>
                    <span className="text-xs font-semibold leading-tight">Student</span>
                    <span className={`text-[10px] leading-tight ${
                      currentUser?.role === 'student' ? 'text-blue-100' : 'text-slate-500'
                    }`}>
                      Browse &amp; Book
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickRoleLogin('broker')}
                    className={`p-2.5 rounded-xl border text-center flex flex-col items-center gap-1 transition-all shadow-2xs ${
                      currentUser?.role === 'broker'
                        ? 'bg-[#0f3a98] border-[#0f3a98] text-white ring-2 ring-[#ffbe00]'
                        : 'bg-[#ffbe00]/15 border-[#ffbe00] hover:bg-[#ffbe00]/25 text-[#0f3a98]'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      currentUser?.role === 'broker' ? 'bg-[#ffbe00] text-[#0f3a98]' : 'bg-[#ffbe00] text-[#0f3a98]'
                    }`}>
                      <FaIcon icon="fa-solid fa-person-walking" className="text-sm" />
                    </div>
                    <span className="text-xs font-semibold leading-tight">Broker</span>
                    <span className={`text-[10px] leading-tight ${
                      currentUser?.role === 'broker' ? 'text-blue-100' : 'text-[#0f3a98]/80'
                    }`}>
                      Scout &amp; Fees
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickRoleLogin('custodian')}
                    className={`p-2.5 rounded-xl border text-center flex flex-col items-center gap-1 transition-all shadow-2xs ${
                      currentUser?.role === 'custodian'
                        ? 'bg-[#0f3a98] border-[#0f3a98] text-white ring-2 ring-[#ffbe00]'
                        : 'bg-white border-blue-200 hover:border-[#0f3a98] text-[#0f3a98]'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      currentUser?.role === 'custodian' ? 'bg-white/15 text-[#ffbe00]' : 'bg-[#0f3a98] text-[#ffbe00]'
                    }`}>
                      <FaIcon icon="fa-solid fa-hotel" className="text-sm" />
                    </div>
                    <span className="text-xs font-semibold leading-tight">Custodian</span>
                    <span className={`text-[10px] leading-tight ${
                      currentUser?.role === 'custodian' ? 'text-blue-100' : 'text-slate-500'
                    }`}>
                      Owner Portal
                    </span>
                  </button>
                </div>

                <p className="text-[10px] text-[#0f3a98]/80 text-center font-normal leading-snug">
                  Pick a role to log straight in and compare Student, Broker, and Custodian views.
                </p>
              </div>

              {/* One-Click Google Authentication (Only in Login) */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 hover:border-[#0f3a98] hover:bg-slate-50 text-slate-700 font-medium text-xs sm:text-sm flex items-center justify-center gap-2.5 transition shadow-sm bg-white"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
                <span>{googleLoading ? 'Connecting Google...' : 'Continue with Google'}</span>
              </button>

              {/* Clean Divider */}
              <div className="relative flex items-center justify-center my-3">
                <div className="border-t border-slate-200 w-full"></div>
                <span className="bg-white px-3 text-[11px] font-normal text-slate-400 uppercase tracking-normal whitespace-nowrap shrink-0">
                  or with credentials
                </span>
                <div className="border-t border-slate-200 w-full"></div>
              </div>

              {/* Login Form */}
              <form onSubmit={handleLogin} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone Number or Email
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <FaIcon icon="fa-solid fa-user" className="text-xs" />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="+256 700 000 000 or email@domain.com"
                      value={loginIdentifier}
                      onChange={e => setLoginIdentifier(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98] focus:border-transparent font-normal bg-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-medium text-slate-700">Password</label>
                    <span className="text-[11px] text-slate-400 font-normal">Optional for demo</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <FaIcon icon="fa-solid fa-lock" className="text-xs" />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      className="w-full pl-9 pr-10 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98] focus:border-transparent font-normal bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <FaIcon
                        icon={showPassword ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'}
                        className="text-xs"
                      />
                    </button>
                  </div>
                </div>

                {/* Remember me & Forgot Password */}
                <div className="flex items-center justify-between text-xs text-slate-500 pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                      className="rounded border-slate-300 text-[#0f3a98] focus:ring-[#0f3a98]"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setRecoverSuccess('');
                      setRecoverIdentifier(loginIdentifier);
                      setRecoverStep('request');
                      setMode('recover');
                    }}
                    className="text-[#0f3a98] hover:underline font-medium"
                  >
                    Forgot password?
                  </button>
                </div>

                {recoverSuccess && mode === 'login' && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                    <FaIcon icon="fa-solid fa-circle-check" className="shrink-0 text-emerald-600" />
                    <span>{recoverSuccess}</span>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white font-medium text-sm shadow-md transition flex items-center justify-center gap-2 mt-2"
                >
                  <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                  <FaIcon icon="fa-solid fa-arrow-right" className="text-xs text-white" />
                </button>
              </form>
            </div>
          ) : mode === 'recover' ? (
            /* ================= ACCOUNT RECOVERY MODE (EMAIL / PHONE LOOKUP) ================= */
            <div className="space-y-4">
              {recoverSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <FaIcon icon="fa-solid fa-circle-check" className="shrink-0 text-emerald-600" />
                  <span>{recoverSuccess}</span>
                </div>
              )}

              {recoverStep === 'request' ? (
                <form onSubmit={handleRequestResetCode} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Registered Email or Phone Number
                    </label>
                    <input
                      type="text"
                      required
                      value={recoverIdentifier}
                      onChange={e => setRecoverIdentifier(e.target.value)}
                      placeholder="e.g. you@gmail.com or 0765458906"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      We&apos;ll send a 6-digit recovery code to the email address linked to your account.
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] disabled:opacity-60 text-white font-medium text-sm shadow-md transition"
                  >
                    {loading ? 'Sending code...' : 'Send 6-Digit Recovery Code'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmResetPassword} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      6-Digit Recovery Code
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={recoverCode}
                      onChange={e => setRecoverCode(e.target.value)}
                      placeholder="123456"
                      className="w-full px-3.5 py-2.5 text-center tracking-[0.35em] font-semibold text-base rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      New Password (min 6 characters)
                    </label>
                    <div className="relative">
                      <input
                        type={showRecoverPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={recoverNewPassword}
                        onChange={e => setRecoverNewPassword(e.target.value)}
                        placeholder="Enter new password"
                        className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRecoverPassword(p => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                      >
                        <FaIcon icon={showRecoverPassword ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'} className="text-xs" />
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] disabled:opacity-60 text-white font-medium text-sm shadow-md transition"
                  >
                    {loading ? 'Resetting password...' : 'Reset Password'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRecoverStep('request');
                      setError('');
                    }}
                    className="w-full py-1.5 text-xs text-[#0f3a98] hover:underline font-medium"
                  >
                    Didn&apos;t get the code? Request a new one
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setRecoverSuccess('');
                }}
                className="w-full py-2 text-xs text-slate-500 hover:text-[#0f3a98] font-medium"
              >
                ← Back to Sign In
              </button>
            </div>
          ) : (
            /* ================= REGISTER MODE (3-STEP WIZARD) ================= */
            <form onSubmit={handleRegister} className="space-y-4">
              {/* Step Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-medium">
                  <span className="text-[#0f3a98]">
                    Step {registerStep} of 3 •{' '}
                    {registerStep === 1
                      ? 'Account Role & Name'
                      : registerStep === 2
                        ? 'Contact & Password'
                        : role === 'student'
                          ? 'University Details'
                          : 'Campus & Location'}
                  </span>
                  <span className="text-slate-400">{Math.round((registerStep / 3) * 100)}%</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[1, 2, 3].map(step => (
                    <div
                      key={step}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        step <= registerStep ? 'bg-[#0f3a98]' : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* STEP 1: Role Picker & Full Name */}
              {registerStep === 1 && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">I am joining as a</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setRole('student')}
                        className={`p-3 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${
                          role === 'student'
                            ? 'border-[#0f3a98] bg-[#0f3a98] text-white shadow-sm'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <FaIcon
                          icon="fa-solid fa-graduation-cap"
                          className={`text-sm ${role === 'student' ? 'text-white' : 'text-slate-500'}`}
                        />
                        <span>Student</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRole('custodian')}
                        className={`p-3 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${
                          role === 'custodian'
                            ? 'border-[#0f3a98] bg-[#0f3a98] text-white shadow-sm'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <FaIcon
                          icon="fa-solid fa-hotel"
                          className={`text-sm ${role === 'custodian' ? 'text-white' : 'text-slate-500'}`}
                        />
                        <span>Custodian</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRole('broker')}
                        className={`p-3 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${
                          role === 'broker'
                            ? 'border-[#0f3a98] bg-[#0f3a98] text-white shadow-sm'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <FaIcon
                          icon="fa-solid fa-handshake"
                          className={`text-sm ${role === 'broker' ? 'text-white' : 'text-slate-500'}`}
                        />
                        <span>Broker</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                        <FaIcon icon="fa-solid fa-id-card" className="text-xs" />
                      </span>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Mary Atuhaire"
                        value={regName}
                        onChange={e => setRegName(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98] font-normal"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Email, Phone & Password */}
              {registerStep === 2 && (
                <div className="space-y-3.5 animate-in fade-in duration-200">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-medium text-slate-700">
                        {role === 'student' ? 'Email Address' : 'Communication Email'}
                      </label>
                      <span className="text-[11px] text-[#0f3a98] font-normal">
                        {role === 'student' ? 'Used for Google sign-in' : 'Booking & payout alerts'}
                      </span>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                        <FaIcon icon="fa-solid fa-envelope" className="text-xs" />
                      </span>
                      <input
                        type="email"
                        required
                        placeholder={
                          role === 'student'
                            ? 'e.g. name@gmail.com or student@mak.ac.ug'
                            : 'Email where you receive client requests'
                        }
                        value={regEmail}
                        onChange={e => setRegEmail(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98] font-normal bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-medium text-slate-700">
                        {role === 'student' ? 'Uganda Phone Number' : 'WhatsApp & Phone Number'}
                      </label>
                      {role !== 'student' && (
                        <span className="text-[11px] text-emerald-700 font-medium">Required</span>
                      )}
                    </div>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                        <FaIcon
                          icon={role === 'student' ? 'fa-solid fa-phone' : 'fa-brands fa-whatsapp'}
                          className={`text-xs ${role !== 'student' ? 'text-emerald-600' : ''}`}
                        />
                      </span>
                      <input
                        type="text"
                        required={role !== 'student'}
                        placeholder={
                          role === 'student'
                            ? 'e.g. +256 700 000 000 (for WhatsApp & calls)'
                            : 'e.g. 0770 000 000 (Active WhatsApp number)'
                        }
                        value={regPhone}
                        onChange={e => setRegPhone(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98] font-normal bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Create Password (min 6 characters)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                        <FaIcon icon="fa-solid fa-lock" className="text-xs" />
                      </span>
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="Create a password"
                        value={regPassword}
                        onChange={e => setRegPassword(e.target.value)}
                        className="w-full pl-9 pr-10 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98] font-normal bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                        title={showRegPassword ? 'Hide password' : 'Show password'}
                      >
                        <FaIcon
                          icon={showRegPassword ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'}
                          className="text-xs"
                        />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Role-Specific Campus Details */}
              {registerStep === 3 && (
                <div className="space-y-3.5 animate-in fade-in duration-200">
                  {role === 'student' ? (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Your University</label>
                        <BoundedSelect
                          value={university}
                          onChange={setUniversity}
                          className="text-sm"
                          buttonClassName="rounded-xl border-slate-300"
                          options={[
                            { value: 'Makerere University', label: 'Makerere University' },
                            { value: 'MUBS', label: 'MUBS (Makerere Business School)' },
                            { value: 'Kyambogo University', label: 'Kyambogo University' },
                            { value: 'Uganda Christian University', label: 'Uganda Christian University (UCU)' },
                            { value: 'KIU', label: 'KIU (Kampala International University)' },
                          ]}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Course Name</label>
                        <input
                          type="text"
                          placeholder="e.g. B. Science in Computer Science"
                          value={course}
                          onChange={e => setCourse(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98] font-normal"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Primary Campus You Serve
                        </label>
                        <BoundedSelect
                          value={university}
                          onChange={setUniversity}
                          className="text-sm"
                          buttonClassName="rounded-xl border-slate-300"
                          options={[
                            { value: 'Makerere University', label: 'Makerere University' },
                            { value: 'MUBS', label: 'MUBS (Makerere Business School)' },
                            { value: 'Kyambogo University', label: 'Kyambogo University' },
                            { value: 'Uganda Christian University', label: 'Uganda Christian University (UCU)' },
                            { value: 'KIU', label: 'KIU (Kampala International University)' },
                          ]}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Operating Area / Location
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                            <FaIcon icon="fa-solid fa-location-dot" className="text-xs" />
                          </span>
                          <input
                            type="text"
                            required
                            placeholder={
                              role === 'custodian'
                                ? 'e.g. Kikoni, Banda, Nakawa, Mukono...'
                                : 'e.g. Kikoni & Wandegeya, Banda, Kansanga...'
                            }
                            value={operatingArea}
                            onChange={e => setOperatingArea(e.target.value)}
                            className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0f3a98] font-normal bg-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Experience in Student Housing
                        </label>
                        <BoundedSelect
                          value={experienceLevel}
                          onChange={setExperienceLevel}
                          className="text-sm"
                          buttonClassName="rounded-xl border-slate-300"
                          options={[
                            { value: 'Less than 1 year', label: 'Less than 1 year' },
                            { value: '1 – 2 years', label: '1 – 2 years' },
                            { value: '3 – 5 years', label: '3 – 5 years' },
                            { value: '5+ years', label: '5+ years' },
                          ]}
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Navigation & Submit Buttons */}
              <div className="flex items-center gap-2 pt-1">
                {registerStep > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setRegisterStep(prev => (prev === 3 ? 2 : 1));
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium text-sm transition flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <FaIcon icon="fa-solid fa-arrow-left" className="text-xs" />
                    <span>Back</span>
                  </button>
                )}

                {registerStep < 3 ? (
                  <button
                    type="button"
                    onClick={handleNextRegisterStep}
                    className="flex-1 py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] text-white font-medium text-sm shadow-md transition flex items-center justify-center gap-2"
                  >
                    <span>Continue</span>
                    <FaIcon icon="fa-solid fa-arrow-right" className="text-xs text-white" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-2.5 rounded-xl bg-[#0f3a98] hover:bg-[#0a2666] disabled:opacity-60 text-white font-medium text-sm shadow-md transition flex items-center justify-center gap-2"
                  >
                    <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
                    <FaIcon icon="fa-solid fa-check" className="text-xs text-[#ffbe00]" />
                  </button>
                )}
              </div>
            </form>
          )}

          {/* Mode switch footer */}
          <div className="pt-3 border-t border-slate-100 text-center text-xs text-slate-500">
            {mode === 'login' ? (
              <span>
                Don't have an account yet?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className="font-medium text-[#0f3a98] hover:underline"
                >
                  Create an account
                </button>
              </span>
            ) : (
              <span>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className="font-medium text-[#0f3a98] hover:underline"
                >
                  Sign in
                </button>
              </span>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
