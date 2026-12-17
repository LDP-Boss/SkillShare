import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Clock, Mail, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SKILL_CATEGORIES } from '../lib/recommendations';
import { isSupabaseConfigured } from '../lib/supabase';
import type { ExperienceLevel } from '../types/database';

const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Beginner-Friendly',
  'Intermediate',
  'Advanced',
  'Expert',
];

export const AuthOnboarding: React.FC = () => {
  const {
    isAuthenticated,
    needsOnboarding,
    currentUser,
    signInWithGoogle,
    signInWithMagicLink,
    enterDemoMode,
    completeOnboarding,
  } = useApp();

  const [email, setEmail] = useState('');
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState(currentUser?.name || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [skillName, setSkillName] = useState('');
  const [category, setCategory] = useState<string>(SKILL_CATEGORIES[0]);
  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceLevel>('Intermediate');

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    const ok = await signInWithMagicLink(email.trim());
    setBusy(false);
    if (ok) setMagicLinkSent(true);
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !skillName.trim()) return;
    setBusy(true);
    await completeOnboarding({
      name,
      bio,
      skillName,
      category,
      experienceLevel,
    });
    setBusy(false);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center p-4 pt-safe pb-safe">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 space-y-5 text-left">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-cyan-300/85">
              Time-Banked Peer Learning
            </p>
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
                <p className="text-[11px] text-slate-300/75">Unused escrow refunded</p>
              </div>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="md:col-span-6 liquid-glass liquid-glass-sheen rounded-[24px] p-6 space-y-5"
          >
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-white tracking-editorial">
                Enter Skill Share
              </h2>
              <p className="text-xs text-slate-300/80">
                Sign in with Google or a passwordless Magic Link.
              </p>
            </div>

            {isSupabaseConfigured ? (
              <div className="space-y-3">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={signInWithGoogle}
                  className="w-full min-h-[44px] rounded-2xl bg-white text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-slate-100 transition cursor-pointer shadow-lg shadow-white/10"
                >
                  Continue with Google
                </motion.button>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-white/12" />
                  <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-slate-400">
                    or Magic Link
                  </span>
                  <div className="flex-grow border-t border-white/12" />
                </div>

                {magicLinkSent ? (
                  <div className="liquid-glass-inner rounded-[16px] border-emerald-400/30 p-3.5 text-xs text-emerald-200">
                    Magic link sent to <strong>{email}</strong>. Open the link
                    on this device to sign in.
                  </div>
                ) : (
                  <form onSubmit={handleMagicLink} className="space-y-2.5">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="liquid-glass-inner w-full min-h-[44px] px-4 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
                    />
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      disabled={busy}
                      type="submit"
                      className="liquid-glass-pill w-full min-h-[44px] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Mail className="h-4 w-4" />
                      Send Magic Link
                    </motion.button>
                  </form>
                )}
              </div>
            ) : (
              <div className="liquid-glass-inner rounded-[16px] border-amber-300/25 p-3.5 text-xs text-amber-100/90 leading-relaxed">
                Supabase environment variables are not configured yet. Explore
                the full app in Interactive Preview Mode or add{' '}
                <code className="font-mono">.env</code> credentials for live
                OAuth and Realtime sync.
              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={enterDemoMode}
              className="w-full min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-white/10"
            >
              Open Interactive Preview (5.00 cr)
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </motion.div>
        </div>
      </div>
    );
  }

  if (needsOnboarding) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center p-4 pt-safe pb-safe">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className="liquid-glass liquid-glass-sheen w-full max-w-md rounded-[24px] p-6 space-y-5"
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
      </div>
    );
  }

  return null;
};
