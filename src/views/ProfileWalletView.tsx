import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Bell,
  BellRing,
  Camera,
  CheckCircle2,
  History,
  Info,
  Lock,
  LogOut,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SKILL_CATEGORIES } from '../lib/recommendations';
import type { ExperienceLevel } from '../types/database';
import { Avatar } from '../components/ui/Avatar';
import { AvatarPickerSheet } from '../components/ui/AvatarPicker';
import { RollingCounter } from '../components/ui/RollingCounter';

const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Beginner-Friendly',
  'Intermediate',
  'Advanced',
  'Expert',
];

export const ProfileWalletView: React.FC = () => {
  const {
    currentUser,
    mySkills,
    learningLogs,
    reviews,
    sessions,
    getSessionParticipants,
    pushEnabled,
    pushStatusNote,
    isDemoMode,
    updateProfileBio,
    updateAvatarUrl,
    updateUserPassword,
    addTeachableSkill,
    removeTeachableSkill,
    enablePushNotifications,
    signOut,
  } = useApp();

  const [name, setName] = useState(currentUser?.name || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [dpSheetOpen, setDpSheetOpen] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [enablingPush, setEnablingPush] = useState(false);

  const [newSkillName, setNewSkillName] = useState('');
  const [newCategory, setNewCategory] = useState<string>(SKILL_CATEGORIES[0]);
  const [newLevel, setNewLevel] = useState<ExperienceLevel>('Intermediate');
  const [addingSkill, setAddingSkill] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const walletHistory = useMemo(() => {
    if (!currentUser) return [];
    return sessions
      .filter(
        (s) =>
          s.status === 'completed' ||
          (s.status === 'removed_by_teacher' && s.credits_transferred > 0)
      )
      .map((s) => {
        const isTeacher = s.teacher_id === currentUser.id;
        if (isTeacher) {
          const mins = s.actual_mins ?? 0;
          const fallbackBase = Number((mins / 30).toFixed(2));
          const base = s.base_credits_earned ?? fallbackBase;
          const bonus =
            s.bonus_credits_earned ?? (mins >= 5 ? fallbackBase : 0);
          return {
            id: s.id,
            skillName: s.skill_name,
            date: s.scheduled_at,
            mins,
            role: 'teaching' as const,
            baseCredits: base,
            bonusCredits: bonus,
            totalCredits: Number((base + bonus).toFixed(2)),
          };
        }
        const mySeat = getSessionParticipants(s.id).find(
          (p) => p.learner_id === currentUser.id
        );
        const spent = mySeat?.credits_transferred ?? s.credits_transferred;
        return {
          id: s.id,
          skillName: s.skill_name,
          date: s.scheduled_at,
          mins: s.actual_mins ?? 0,
          role: 'learning' as const,
          baseCredits: spent,
          bonusCredits: 0,
          totalCredits: spent,
        };
      });
  }, [currentUser, getSessionParticipants, sessions]);

  if (!currentUser) return null;

  const myReviews = reviews.filter((r) => r.reviewee_id === currentUser.id);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    await updateProfileBio(name, bio);
    setSavingProfile(false);
  };

  const handleSelectAvatar = async (nextUrl: string | null) => {
    setSavingAvatar(true);
    const ok = await updateAvatarUrl(nextUrl);
    setSavingAvatar(false);
    if (ok) {
      setDpSheetOpen(false);
    }
  };

  const handleEnableNotifications = () => {
    // Call immediately on tap without awaiting earlier work so browsers preserve user gesture
    setEnablingPush(true);
    void enablePushNotifications().finally(() => {
      setEnablingPush(false);
    });
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    setAddingSkill(true);
    const ok = await addTeachableSkill({
      skillName: newSkillName,
      category: newCategory,
      experienceLevel: newLevel,
    });
    setAddingSkill(false);
    if (ok) setNewSkillName('');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (newPassword.length < 6) {
      setPwError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }

    setSavingPassword(true);
    const res = await updateUserPassword(newPassword);
    setSavingPassword(false);

    if (!res.ok) {
      setPwError(res.error || 'Could not update password.');
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    setPwSuccess('Password updated successfully.');
  };

  return (
    <div className="space-y-6">
      <section className="pt-2 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1 text-left">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan-300/85">
            Member Ledger
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-white tracking-editorial leading-[1.02]">
            Profile & Wallet
          </h1>
        </div>

        <motion.button
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={signOut}
          className="liquid-glass-pill min-h-[44px] px-4 text-slate-200 text-xs font-medium flex items-center gap-2 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </motion.button>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Wallet, Web Push & Learning Logs */}
        <div className="md:col-span-5 space-y-4">
          {/* Hero Available Balance Card */}
          <div className="liquid-glass liquid-glass-sheen rounded-[24px] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-300/80">
                Available Balance
              </span>
              <Wallet className="h-4 w-4 text-cyan-300" />
            </div>
            <div className="flex items-baseline gap-2">
              <RollingCounter
                value={currentUser.credits}
                className="font-display text-5xl text-white tracking-editorial"
              />
              <span className="text-sm text-slate-300/85">credits</span>
            </div>
            <p className="text-xs text-slate-300/75 tabular-nums">
              Equals {Math.round(currentUser.credits * 30)} minutes of learning
              (30m = 1.00 cr). Earn 2× credits when teaching (5+ mins).
            </p>

            <div className="pt-3 border-t border-white/12 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                {currentUser.is_flagged ? (
                  <>
                    <ShieldAlert className="h-4 w-4 text-rose-300" />
                    <span className="text-rose-200">
                      Account flagged (3+ blocks)
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4 text-emerald-300" />
                    <span className="text-slate-200">Good standing</span>
                  </>
                )}
              </div>
              <span className="text-xs text-amber-200/95 tabular-nums">
                ★ {currentUser.avg_rating.toFixed(1)} by{' '}
                {currentUser.review_count}
              </span>
            </div>
          </div>

          {/* Wallet History (Base Teaching + Teaching Bonus Split) */}
          <div className="liquid-glass rounded-[24px] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white flex items-center gap-1.5">
                <History className="h-4 w-4 text-cyan-300" />
                Wallet History
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/10 border border-emerald-300/20 text-[10px] font-mono text-emerald-200">
                <Sparkles className="h-2.5 w-2.5" />
                2× Teaching
              </span>
            </div>
            {walletHistory.length === 0 ? (
              <p className="text-xs text-slate-300/80">
                Completed classes will show Base Teaching, Teaching Bonus (2×),
                and credits paid here.
              </p>
            ) : (
              <div className="space-y-2">
                {walletHistory.map((item) => (
                  <div
                    key={item.id}
                    className="liquid-glass-inner rounded-[16px] px-3.5 py-2.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-white truncate">
                        {item.skillName}
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums shrink-0 ${
                          item.role === 'teaching'
                            ? 'text-emerald-300'
                            : 'text-slate-200'
                        }`}
                      >
                        {item.role === 'teaching' ? '+' : '-'}
                        {item.totalCredits.toFixed(2)} cr
                      </span>
                    </div>

                    {item.role === 'teaching' ? (
                      <div className="grid grid-cols-2 gap-1.5 text-[11px] tabular-nums pt-1 border-t border-white/10">
                        <div className="text-slate-300/85">
                          Base Teaching:{' '}
                          <span className="text-white font-medium">
                            +{item.baseCredits.toFixed(2)} cr
                          </span>
                        </div>
                        <div className="text-emerald-200/90 text-right">
                          Teaching Bonus:{' '}
                          <span className="text-emerald-300 font-medium">
                            +{item.bonusCredits.toFixed(2)} cr
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        Learning session · {item.mins}m paid
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Notifications Card */}
          <div className="liquid-glass rounded-[24px] p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Class & Message Notifications
                </h2>
                <p className="text-xs text-slate-300/80 mt-0.5">
                  Receive 15-minute class reminders, booking updates, messages,
                  and new reviews.
                </p>
              </div>
              {pushEnabled ? (
                <BellRing className="h-4 w-4 text-emerald-300 shrink-0" />
              ) : (
                <Bell className="h-4 w-4 text-slate-300/80 shrink-0" />
              )}
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              disabled={enablingPush}
              onClick={handleEnableNotifications}
              className={`w-full min-h-[44px] text-xs font-semibold transition cursor-pointer disabled:opacity-60 ${
                pushEnabled
                  ? 'liquid-glass-pill border-emerald-400/40 text-emerald-100'
                  : 'rounded-2xl bg-white hover:bg-slate-100 text-slate-950 shadow-lg shadow-white/10'
              }`}
            >
              {enablingPush
                ? 'Enabling Notifications...'
                : pushEnabled
                  ? 'Notifications Active'
                  : 'Enable Notifications'}
            </motion.button>

            {pushStatusNote && (
              <div
                className={`rounded-2xl p-3 text-xs flex items-start gap-2 border ${
                  pushEnabled
                    ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-100'
                    : 'bg-amber-500/12 border-amber-300/30 text-amber-100'
                }`}
              >
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{pushStatusNote}</span>
              </div>
            )}
          </div>

          {/* Completed Learning Logs */}
          <div className="liquid-glass rounded-[24px] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">
              Completed Learning Logs
            </h2>
            {learningLogs.length === 0 ? (
              <p className="text-xs text-slate-300/80">
                Complete 2 sessions in any topic to unlock Recommended Next
                Steps on Discover.
              </p>
            ) : (
              <div className="space-y-2">
                {learningLogs.map((log) => (
                  <div
                    key={log.id}
                    className="liquid-glass-inner flex items-center justify-between rounded-[16px] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-white">
                        {log.skill_name}
                      </p>
                      <p className="text-[11px] text-slate-300/75">
                        {log.category}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                      {log.completed_count}x
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Public Mentor Profile + Skills I Can Teach + Reviews */}
        <div className="md:col-span-7 space-y-4">
          <form
            onSubmit={handleSaveProfile}
            className="liquid-glass rounded-[24px] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDpSheetOpen(true)}
                  aria-label="Change profile picture"
                  className="relative group cursor-pointer rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                >
                  <Avatar
                    name={name || currentUser.name}
                    avatarUrl={currentUser.avatar_url}
                    size="lg"
                  />
                  <span className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-white text-slate-950 flex items-center justify-center shadow-md border border-slate-900/20">
                    <Camera className="h-3.5 w-3.5" />
                  </span>
                </button>
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Public Mentor Profile
                  </h2>
                  <p className="text-xs text-slate-300/80">
                    Tap your photo to choose a preset DP or use SVG initials.
                  </p>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setDpSheetOpen(true)}
                className="liquid-glass-pill min-h-[44px] px-4 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5 text-amber-200" />
                Change Photo
              </motion.button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1">
                  Short Teaching Bio
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="liquid-glass-inner w-full p-3.5 rounded-[16px] text-sm text-white"
                />
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={savingProfile}
              type="submit"
              className="min-h-[44px] px-5 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 text-xs font-semibold transition cursor-pointer shadow-lg shadow-white/10"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </motion.button>
          </form>

          {/* Skills I Can Teach ONLY (No "want to learn" wishlist) */}
          <div className="liquid-glass rounded-[24px] p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Skills I Can Teach
              </h2>
              <p className="text-xs text-slate-300/80 mt-0.5">
                List the topics you mentor others on.
              </p>
            </div>

            <div className="space-y-2">
              {mySkills.map((sk) => (
                <div
                  key={sk.id}
                  className="liquid-glass-inner flex items-center justify-between gap-3 rounded-[16px] px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {sk.skill_name}
                    </p>
                    <p className="text-[11px] text-slate-300/75">
                      {sk.category} · {sk.experience_level}
                    </p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={() => removeTeachableSkill(sk.id)}
                    aria-label={`Remove ${sk.skill_name}`}
                    className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-300/75 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </motion.button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddSkill}
              className="pt-3 border-t border-white/12 grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <input
                type="text"
                required
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="Add teachable skill..."
                className="liquid-glass-inner sm:col-span-5 min-h-[44px] px-3.5 rounded-[16px] text-xs text-white placeholder:text-slate-400/70"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="liquid-glass-inner sm:col-span-4 min-h-[44px] px-2.5 rounded-[16px] text-xs text-white"
              >
                {SKILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={newLevel}
                onChange={(e) =>
                  setNewLevel(e.target.value as ExperienceLevel)
                }
                className="liquid-glass-inner sm:col-span-3 min-h-[44px] px-2.5 rounded-[16px] text-xs text-white"
              >
                {EXPERIENCE_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={addingSkill}
                type="submit"
                className="liquid-glass-pill sm:col-span-12 min-h-[44px] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Teachable Skill
              </motion.button>
            </form>
          </div>

          {/* Received Reviews */}
          <div className="liquid-glass rounded-[24px] p-5 space-y-3">
            <h2 className="text-base font-semibold text-white">
              Reviews ({myReviews.length})
            </h2>
            {myReviews.length === 0 ? (
              <p className="text-xs text-slate-300/80">
                Completed sessions appear here once learners or teachers submit
                ratings.
              </p>
            ) : (
              <div className="space-y-2.5">
                {myReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="liquid-glass-inner rounded-[16px] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">
                        {rev.reviewer_name || 'Peer Member'}
                      </span>
                      <span className="text-amber-200 flex items-center gap-1 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                        {rev.rating}.0
                      </span>
                    </div>
                    {rev.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {rev.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-full bg-white/[0.08] border border-white/10 text-[10px] text-slate-200"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    {rev.comment && (
                      <p className="text-xs text-slate-200/90">{rev.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {!isDemoMode && (
            <form
              onSubmit={handleChangePassword}
              className="liquid-glass rounded-[24px] p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Password & Security
                  </h2>
                  <p className="text-xs text-slate-300/80 mt-0.5">
                    Update your account password anytime.
                  </p>
                </div>
                <Lock className="h-4 w-4 text-cyan-300 shrink-0" />
              </div>

              {pwError && (
                <div
                  role="alert"
                  className="liquid-glass-inner rounded-[16px] border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-100 flex items-start gap-2"
                >
                  <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
                  <span>{pwError}</span>
                </div>
              )}

              {pwSuccess && (
                <div
                  role="status"
                  className="liquid-glass-inner rounded-[16px] border-emerald-400/45 bg-emerald-500/15 p-3 text-xs text-emerald-100 flex items-start gap-2"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                  <span>{pwSuccess}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-xs text-white placeholder:text-slate-400/70"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-xs text-white placeholder:text-slate-400/70"
                />
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={savingPassword}
                type="submit"
                className="liquid-glass-pill min-h-[44px] px-5 text-white text-xs font-semibold cursor-pointer"
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </motion.button>
            </form>
          )}
        </div>
      </div>
      <AvatarPickerSheet
        open={dpSheetOpen}
        value={currentUser.avatar_url}
        saving={savingAvatar}
        onSelect={handleSelectAvatar}
        onClose={() => setDpSheetOpen(false)}
      />
    </div>
  );
};
