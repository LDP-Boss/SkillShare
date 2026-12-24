import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  Mail,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SKILL_CATEGORIES } from '../lib/recommendations';
import { isSupabaseConfigured } from '../lib/supabase';
import type { ExperienceLevel } from '../types/database';
import { Avatar } from './ui/Avatar';
import { AvatarPicker } from './ui/AvatarPicker';
import { GlassButton, GlassSegments, GlassView } from './glass';
import { TopUtilityControls } from './TopUtilityControls';
import { Footer } from './Footer';

const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Beginner-Friendly',
  'Intermediate',
  'Advanced',
  'Expert',
];

type AuthMode = 'signin' | 'signup' | 'reset';

export const AuthOnboarding: React.FC = () => {
  const {
    isAuthenticated,
    needsOnboarding,
    currentUser,
    signInWithGoogle,
    sendEmailOtp,
    verifyEmailOtp,
    signInWithPassword,
    signUpWithPassword,
    resetPasswordForEmail,
    enterDemoMode,
    completeOnboarding,
  } = useApp();

  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showEmailOtp, setShowEmailOtp] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [otpStep, setOtpStep] = useState<'email' | 'verify'>('email');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const authFormRef = useRef<HTMLDivElement | null>(null);

  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState(currentUser?.name || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    currentUser?.avatar_url || '/avatars/avatar-1.svg'
  );
  const [skillName, setSkillName] = useState('');
  const [category, setCategory] = useState<string>(SKILL_CATEGORIES[0]);
  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceLevel>('Intermediate');

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (showEmailOtp && otpStep === 'verify') {
      const id = setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 60);
      return () => clearTimeout(id);
    }
  }, [showEmailOtp, otpStep]);

  const handleModeSwitch = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthError(null);
    setAuthSuccess(null);
  };

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setAuthError('Please enter both your email address and password.');
      return;
    }

    if (authMode === 'signup' && password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    if (authMode === 'signin') {
      const res = await signInWithPassword(trimmedEmail, password);
      if (!res.ok) {
        setAuthError(
          res.error || 'Could not sign in. Check your email and password.'
        );
      } else {
        setAuthSuccess('Signed in successfully. Loading your workspace...');
      }
    } else {
      const res = await signUpWithPassword(trimmedEmail, password);
      if (!res.ok) {
        setAuthError(res.error || 'Could not create account.');
      } else if (res.needsEmailConfirmation) {
        setAuthSuccess(
          `Account created for ${trimmedEmail}. Check your inbox to confirm your email before signing in.`
        );
      } else {
        setAuthSuccess('Account created! Setting up your starter wallet...');
      }
    }
    setBusy(false);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setAuthError('Please enter your email address to receive a reset link.');
      return;
    }

    setBusy(true);
    const res = await resetPasswordForEmail(trimmedEmail);
    setBusy(false);

    if (!res.ok) {
      setAuthError(res.error || 'Could not send password reset email.');
    } else {
      setAuthSuccess(
        `Check your email (${trimmedEmail}) for a link to reset your password.`
      );
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    const target = (otpEmail || email).trim();
    if (!target) {
      setAuthError('Enter your email address to receive a verification code.');
      return;
    }
    setOtpEmail(target);
    setBusy(true);
    const ok = await sendEmailOtp(target);
    setBusy(false);
    if (ok) {
      setOtpDigits(['', '', '', '', '', '']);
      setOtpStep('verify');
      setResendCooldown(60);
      setAuthSuccess(`Sent a verification code to ${target}.`);
    }
  };

  const submitOtpCode = async (code: string) => {
    const target = (otpEmail || email).trim();
    if (!target) {
      setAuthError('Missing email address for code verification.');
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setAuthError('Please enter your complete verification code.');
      return;
    }
    setAuthError(null);
    setAuthSuccess(null);
    setBusy(true);
    const ok = await verifyEmailOtp(target, code);
    setBusy(false);
    if (!ok) {
      setAuthError(
        'Invalid or expired verification code. Please check or resend.'
      );
    }
  };

  const handleOtpDigitChange = (index: number, rawVal: string) => {
    const digitsOnly = rawVal.replace(/\D/g, '');
    if (!digitsOnly) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    if (digitsOnly.length > 1) {
      // Handle autofill / multi-char paste directly into a single input
      const next = [...otpDigits];
      for (let i = 0; i < digitsOnly.length && index + i < 6; i += 1) {
        next[index + i] = digitsOnly[i];
      }
      setOtpDigits(next);
      const focusIdx = Math.min(5, index + digitsOnly.length);
      otpInputRefs.current[focusIdx]?.focus();
      const joined = next.join('');
      if (/^\d{6}$/.test(joined)) {
        void submitOtpCode(joined);
      }
      return;
    }

    const next = [...otpDigits];
    next[index] = digitsOnly[0];
    setOtpDigits(next);
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
    const joined = next.join('');
    if (/^\d{6}$/.test(joined)) {
      void submitOtpCode(joined);
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    const focusIdx = Math.min(5, pasted.length - 1);
    otpInputRefs.current[Math.max(0, focusIdx)]?.focus();
    if (pasted.length === 6) {
      void submitOtpCode(pasted);
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !skillName.trim()) return;
    setBusy(true);
    await completeOnboarding({
      name,
      bio,
      avatarUrl,
      skillName,
      category,
      experienceLevel,
    });
    setBusy(false);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-[100dvh] flex flex-col">
        {/* Top Glass Navigation Bar with Prominent Demo, Sign In, Light/Dark & Appearance */}
        <header className="sticky top-0 z-30 px-4 pt-safe pb-2">
          <GlassView
            variant="surface"
            className="max-w-5xl mx-auto rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2.5">
              <img
                src="/favicon.png"
                alt="Skill Share logo"
                className="h-7 w-7 rounded-lg object-cover border border-white/20 shrink-0"
              />
              <span className="font-display text-xl text-white leading-none tracking-editorial">
                Skill Share
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <GlassButton
                variant="pill"
                onClick={() =>
                  authFormRef.current?.scrollIntoView({ behavior: 'smooth' })
                }
                className="hidden md:inline-flex px-3.5 text-xs"
              >
                Sign In
              </GlassButton>
              <TopUtilityControls showDemoAction={true} />
            </div>
          </GlassView>
        </header>

        <div className="flex-1 flex flex-col justify-center px-4 py-6 pb-safe">
          <div className="w-full max-w-4xl mx-auto space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-6 space-y-5 text-left">
                <div className="flex items-center gap-3">
                  <img
                    src="/icon-192.png"
                    alt="Skill Share logo"
                    className="h-12 w-12 rounded-2xl object-cover border border-white/20 shadow-lg shrink-0"
                  />
                  <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-cyan-300/85">
                    Time-Banked Peer Learning
                  </p>
                </div>
                <h1 className="font-display text-5xl sm:text-6xl text-white leading-[0.98] tracking-editorial">
                  Teach what you know. Learn by the minute.
                </h1>
                <p className="text-sm text-slate-300/85 leading-relaxed max-w-md">
                  A zero-budget community where every 30 minutes of teaching
                  earns 1.0 credit (2× bonus for live classes). New members begin
                  with{' '}
                  <span className="text-white font-semibold tabular-nums">
                    5.0 starter credits
                  </span>{' '}
                  (2.5 hours).
                </p>

                <div className="grid grid-cols-2 gap-3 max-w-sm pt-1">
                  <GlassView variant="inner" className="rounded-[18px] p-3.5 space-y-1">
                    <Wallet className="h-4 w-4 text-cyan-300" />
                    <p className="text-sm font-semibold text-white tabular-nums">
                      5.00 cr
                    </p>
                    <p className="text-[11px] text-slate-300/75">Starter balance</p>
                  </GlassView>
                  <GlassView variant="inner" className="rounded-[18px] p-3.5 space-y-1">
                    <Clock className="h-4 w-4 text-violet-300" />
                    <p className="text-sm font-semibold text-white tabular-nums">
                      1 min precision
                    </p>
                    <p className="text-[11px] text-slate-300/75">
                      Unused credits refunded
                    </p>
                  </GlassView>
                </div>
              </div>

              <div ref={authFormRef} className="md:col-span-6">
                <GlassView
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                  className="rounded-[24px] p-6 space-y-4"
                >
              {authMode === 'reset' ? (
                <>
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold text-white tracking-editorial">
                      Reset your password
                    </h2>
                    <p className="text-xs text-slate-300/80">
                      Enter your account email and we&apos;ll send you a
                      password reset link.
                    </p>
                  </div>

                  {authError && (
                    <div
                      role="alert"
                      className="liquid-glass-inner rounded-[16px] border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-100 flex items-start gap-2"
                    >
                      <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
                      <span>{authError}</span>
                    </div>
                  )}

                  {authSuccess && (
                    <div
                      role="status"
                      className="liquid-glass-inner rounded-[16px] border-emerald-400/45 bg-emerald-500/15 p-3 text-xs text-emerald-100 flex items-start gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                      <span>{authSuccess}</span>
                    </div>
                  )}

                  <form onSubmit={handleResetPassword} className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-200 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="liquid-glass-inner w-full min-h-[44px] px-4 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
                      />
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      disabled={busy}
                      type="submit"
                      className="w-full min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-white/10"
                    >
                      {busy ? 'Sending...' : 'Send Reset Link'}
                    </motion.button>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => handleModeSwitch('signin')}
                      className="liquid-glass-pill w-full min-h-[44px] text-slate-200 hover:text-white font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to Sign In
                    </motion.button>
                  </form>
                </>
              ) : (
                <>
                  {/* Sign In / Sign Up Toggle Tabs */}
                  <GlassSegments
                    layoutId="authModePill"
                    value={authMode === 'signup' ? 'signup' : 'signin'}
                    onChange={(tab) => handleModeSwitch(tab)}
                    options={[
                      { id: 'signin', label: 'Sign In' },
                      { id: 'signup', label: 'Sign Up' },
                    ]}
                  />

                  <div className="space-y-0.5">
                    <h2 className="text-lg font-semibold text-white tracking-editorial">
                      {authMode === 'signin'
                        ? 'Welcome back to Skill Share'
                        : 'Create your free account'}
                    </h2>
                    <p className="text-xs text-slate-300/80">
                      {authMode === 'signin'
                        ? 'Sign in with your email & password, or use another option below.'
                        : 'Start with 5.00 free learning credits (2.5 hours).'}
                    </p>
                  </div>

                  {/* Inline Error & Success Feedback */}
                  {authError && (
                    <div
                      role="alert"
                      className="liquid-glass-inner rounded-[16px] border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-100 flex items-start gap-2"
                    >
                      <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
                      <span>{authError}</span>
                    </div>
                  )}

                  {authSuccess && (
                    <div
                      role="status"
                      className="liquid-glass-inner rounded-[16px] border-emerald-400/45 bg-emerald-500/15 p-3 text-xs text-emerald-100 flex items-start gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                      <span>{authSuccess}</span>
                    </div>
                  )}

                  {/* Primary Email & Password Form */}
                  <form onSubmit={handlePasswordAuth} className="space-y-2.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-200 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="liquid-glass-inner w-full min-h-[44px] px-4 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-200 mb-1">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="password"
                          required
                          minLength={6}
                          autoComplete={
                            authMode === 'signin'
                              ? 'current-password'
                              : 'new-password'
                          }
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={
                            authMode === 'signin'
                              ? 'Enter your password'
                              : 'Minimum 6 characters'
                          }
                          className="liquid-glass-inner w-full min-h-[44px] pl-10 pr-4 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
                        />
                      </div>

                      {authMode === 'signin' && (
                        <div className="flex justify-end mt-1.5">
                          <button
                            type="button"
                            onClick={() => handleModeSwitch('reset')}
                            className="text-xs text-cyan-200 hover:text-white underline decoration-cyan-300/30 underline-offset-4 cursor-pointer transition-colors"
                          >
                            Forgot password?
                          </button>
                        </div>
                      )}
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      disabled={busy}
                      type="submit"
                      className="w-full min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-white/10"
                    >
                      {busy
                        ? 'Please wait...'
                        : authMode === 'signin'
                          ? 'Sign In'
                          : 'Create Account'}
                    </motion.button>
                  </form>

                  {/* Secondary Auth Options */}
                  <div className="relative flex py-0.5 items-center">
                    <div className="flex-grow border-t border-white/12" />
                    <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-slate-400">
                      or continue with
                    </span>
                    <div className="flex-grow border-t border-white/12" />
                  </div>

                  {isSupabaseConfigured ? (
                    <div className="space-y-2.5">
                      <GlassButton
                        variant="pill"
                        onClick={signInWithGoogle}
                        className="w-full px-4 text-xs font-medium"
                      >
                        Sign in with Google
                      </GlassButton>

                      <GlassButton
                        variant="pill"
                        onClick={() => {
                          setShowEmailOtp((prev) => !prev);
                          setAuthError(null);
                          setAuthSuccess(null);
                        }}
                        className="w-full px-4 text-xs font-medium"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-amber-200" />
                        Sign in with verification code
                      </GlassButton>

                      {showEmailOtp && (
                        <div className="liquid-glass-inner rounded-[18px] p-3.5 space-y-3">
                          {otpStep === 'email' ? (
                            <form onSubmit={handleSendOtp} className="space-y-2.5">
                              <p className="text-[11px] text-slate-300/85">
                                We&apos;ll send a verification code to your email.
                              </p>
                              <div className="flex gap-2">
                                <input
                                  type="email"
                                  required
                                  value={otpEmail || email}
                                  onChange={(e) => setOtpEmail(e.target.value)}
                                  placeholder="Enter your email address..."
                                  className="liquid-glass-inner flex-1 min-h-[44px] px-3.5 rounded-[14px] text-xs text-white placeholder:text-slate-400/70"
                                />
                                <GlassButton
                                  variant="primary"
                                  type="submit"
                                  disabled={busy}
                                  className="px-4 text-xs shrink-0"
                                >
                                  <Mail className="h-3.5 w-3.5" />
                                  {busy ? 'Sending...' : 'Send Code'}
                                </GlassButton>
                              </div>
                            </form>
                          ) : (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                void submitOtpCode(otpDigits.join(''));
                              }}
                              className="space-y-3"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="text-slate-200 truncate">
                                  Code sent to <strong>{otpEmail || email}</strong>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOtpStep('email');
                                    setOtpDigits(['', '', '', '', '', '']);
                                  }}
                                  className="text-cyan-200 hover:text-white underline underline-offset-4 shrink-0 cursor-pointer"
                                >
                                  Change Email
                                </button>
                              </div>

                              <p className="text-[11px] text-slate-300/80">
                                Enter verification code
                              </p>

                              <div
                                className="grid grid-cols-6 gap-1.5"
                                role="group"
                                aria-label="Enter verification code"
                              >
                                {otpDigits.map((digit, idx) => (
                                  <input
                                    key={idx}
                                    ref={(el) => {
                                      otpInputRefs.current[idx] = el;
                                    }}
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete={
                                      idx === 0 ? 'one-time-code' : 'off'
                                    }
                                    maxLength={1}
                                    aria-label={`Digit ${idx + 1}`}
                                    value={digit}
                                    onChange={(e) =>
                                      handleOtpDigitChange(idx, e.target.value)
                                    }
                                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                                    onPaste={handleOtpPaste}
                                    className="liquid-glass-inner h-12 w-full rounded-xl text-center text-base font-mono font-bold text-white tabular-nums"
                                  />
                                ))}
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  disabled={resendCooldown > 0 || busy}
                                  onClick={() => void handleSendOtp()}
                                  className="min-h-[36px] text-xs text-slate-300 hover:text-white disabled:opacity-50 underline underline-offset-4 cursor-pointer tabular-nums"
                                >
                                  {resendCooldown > 0
                                    ? `Resend code in ${resendCooldown}s`
                                    : 'Resend Code'}
                                </button>

                                <GlassButton
                                  variant="primary"
                                  type="submit"
                                  disabled={
                                    busy || otpDigits.join('').length !== 6
                                  }
                                  className="px-4 text-xs"
                                >
                                  {busy ? 'Verifying...' : 'Verify & Sign In'}
                                </GlassButton>
                              </div>
                            </form>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="liquid-glass-inner rounded-[16px] border-amber-300/25 p-3 text-xs text-amber-100/90 leading-relaxed">
                      Local preview detected (no{' '}
                      <code className="font-mono">.env</code> Supabase keys).
                      Click <strong>Demo</strong> above or configure{' '}
                      <code className="font-mono">.env</code> for live auth.
                    </div>
                  )}
                </>
              )}

              <GlassButton
                variant="pill"
                onClick={enterDemoMode}
                className="w-full text-slate-100 font-semibold text-xs"
              >
                Preview this app (Demo · 5.00 cr)
                <ArrowRight className="h-3.5 w-3.5" />
              </GlassButton>
                </GlassView>
              </div>
            </div>

            <Footer />
          </div>
        </div>
      </div>
    );
  }

  if (needsOnboarding) {
    return (
      <div className="min-h-[100dvh] flex flex-col justify-center p-4 pt-safe pb-safe">
        <div className="w-full max-w-md mx-auto space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="liquid-glass liquid-glass-sheen w-full rounded-[24px] p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-cyan-300/85">
                  Starter Wallet Ready
                </p>
                <h1 className="font-display text-3xl text-white mt-0.5 tracking-editorial">
                  Skills I Can Teach
                </h1>
              </div>
              <div className="liquid-glass-pill px-3 py-1.5 text-cyan-100 text-xs font-semibold tabular-nums shrink-0">
                5.00 cr
              </div>
            </div>

            <p className="text-xs text-slate-300/85 leading-relaxed">
              List one topic you can teach to join the directory. You can browse
              and book any skill directly on the Discover feed.
            </p>

            <form onSubmit={handleOnboardingSubmit} className="space-y-3.5">
              <div className="flex items-center gap-3 pb-1">
                <Avatar
                  name={name || currentUser?.name || 'Member'}
                  avatarUrl={avatarUrl}
                  size="lg"
                />
                <div className="text-xs text-slate-300/80">
                  <p className="font-semibold text-white">Your Profile Look</p>
                  <p>Pick a preset DP or stick with initials.</p>
                </div>
              </div>

              <AvatarPicker value={avatarUrl} onChange={setAvatarUrl} />

              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1">
                  Teachable Skill Tag
                </label>
                <input
                  type="text"
                  required
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                  placeholder="e.g., React & TypeScript, Spanish Conversation"
                  className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-200 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="liquid-glass-inner w-full min-h-[44px] px-3 rounded-[16px] text-sm text-white"
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-200 mb-1">
                    Experience Level
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) =>
                      setExperienceLevel(e.target.value as ExperienceLevel)
                    }
                    className="liquid-glass-inner w-full min-h-[44px] px-3 rounded-[16px] text-sm text-white"
                  >
                    {EXPERIENCE_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1">
                  Short Bio
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="How do you approach 1-on-1 sessions?"
                  className="liquid-glass-inner w-full p-3.5 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
                />
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={busy}
                type="submit"
                className="w-full min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-sm transition cursor-pointer shadow-lg shadow-white/10"
              >
                {busy ? 'Saving Profile...' : 'Continue to Discover (5.00 cr)'}
              </motion.button>
            </form>
          </motion.div>

          <Footer />
        </div>
      </div>
    );
  }

  return null;
};
