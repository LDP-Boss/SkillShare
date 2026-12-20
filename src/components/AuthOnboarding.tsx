import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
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
    signInWithMagicLink,
    signInWithPassword,
    signUpWithPassword,
    resetPasswordForEmail,
    enterDemoMode,
    completeOnboarding,
  } = useApp();

  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showEmailVerify, setShowEmailVerify] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState('');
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

  const handleEmailVerificationLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    const target = (verifyEmail || email).trim();
    if (!target) {
      setAuthError(
        'Enter your email address to receive a one-click verification link.'
      );
      return;
    }
    setBusy(true);
    const ok = await signInWithMagicLink(target);
    setBusy(false);
    if (ok) {
      setAuthSuccess(
        `Verification link sent to ${target}. Open the link on this device to sign in.`
      );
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
      <div className="min-h-[100dvh] flex flex-col justify-center px-4 py-8 pt-safe pb-safe">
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
                A zero-budget community where every 30 minutes of teaching earns
                1.0 credit. New members begin with{' '}
                <span className="text-white font-semibold tabular-nums">
                  5.0 starter credits
                </span>{' '}
                (2.5 hours).
              </p>

              <div className="grid grid-cols-2 gap-3 max-w-sm pt-1">
                <div className="liquid-glass-inner rounded-[18px] p-3.5 space-y-1">
                  <Wallet className="h-4 w-4 text-cyan-300" />
                  <p className="text-sm font-semibold text-white tabular-nums">
                    5.00 cr
                  </p>
                  <p className="text-[11px] text-slate-300/75">Starter balance</p>
                </div>
                <div className="liquid-glass-inner rounded-[18px] p-3.5 space-y-1">
                  <Clock className="h-4 w-4 text-violet-300" />
                  <p className="text-sm font-semibold text-white tabular-nums">
                    1 min precision
                  </p>
                  <p className="text-[11px] text-slate-300/75">
                    Unused credits refunded
                  </p>
                </div>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
              className="md:col-span-6 liquid-glass liquid-glass-sheen rounded-[24px] p-6 space-y-4"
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
                  <div className="liquid-glass-inner rounded-full p-1 grid grid-cols-2 gap-1">
                    {(
                      [
                        { id: 'signin', label: 'Sign In' },
                        { id: 'signup', label: 'Sign Up' },
                      ] as const
                    ).map((tab) => {
                      const active = authMode === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => handleModeSwitch(tab.id)}
                          className={`relative min-h-[44px] rounded-full text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'text-white'
                              : 'text-slate-300/80 hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="authModePill"
                              transition={{
                                type: 'spring',
                                stiffness: 400,
                                damping: 30,
                              }}
                              className="liquid-glass-pill-active absolute inset-0"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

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
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={signInWithGoogle}
                        className="liquid-glass-pill w-full min-h-[44px] px-4 text-white font-medium text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        Sign in with Google
                      </motion.button>

                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() => setShowEmailVerify((prev) => !prev)}
                        className="liquid-glass-pill w-full min-h-[44px] px-4 text-white font-medium text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Sign in with Email Verification
                      </motion.button>

                      <p className="text-[11px] text-slate-300/75 text-center">
                        We&apos;ll send a one-click verification link to your
                        email.
                      </p>

                      {showEmailVerify && (
                        <form
                          onSubmit={handleEmailVerificationLink}
                          className="flex gap-2 pt-1"
                        >
                          <input
                            type="email"
                            required
                            value={verifyEmail || email}
                            onChange={(e) => setVerifyEmail(e.target.value)}
                            placeholder="Enter your email address..."
                            className="liquid-glass-inner flex-1 min-h-[44px] px-3.5 rounded-[16px] text-xs text-white placeholder:text-slate-400/70"
                          />
                          <motion.button
                            whileTap={{ scale: 0.97 }}
                            disabled={busy}
                            type="submit"
                            className="liquid-glass-pill min-h-[44px] px-4 text-xs font-semibold text-white shrink-0 cursor-pointer"
                          >
                            Send Link
                          </motion.button>
                        </form>
                      )}
                    </div>
                  ) : (
                    <div className="liquid-glass-inner rounded-[16px] border-amber-300/25 p-3 text-xs text-amber-100/90 leading-relaxed">
                      Local preview detected (no{' '}
                      <code className="font-mono">.env</code> Supabase keys).
                      Use Interactive Preview below or configure{' '}
                      <code className="font-mono">.env</code> for live auth.
                    </div>
                  )}
                </>
              )}

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={enterDemoMode}
                className="liquid-glass-pill w-full min-h-[44px] text-slate-100 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                Open Interactive Preview (5.00 cr)
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.button>
            </motion.div>
          </div>

          <Footer />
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
