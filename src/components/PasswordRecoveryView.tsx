import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Footer } from './Footer';

export const PasswordRecoveryView: React.FC = () => {
  const { updateUserPassword, clearPasswordRecovery } = useApp();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please enter the same password twice.');
      return;
    }

    setBusy(true);
    const res = await updateUserPassword(newPassword);
    setBusy(false);

    if (!res.ok) {
      setError(
        res.error ||
          'Could not update your password. Request a fresh reset link if this one expired.'
      );
      return;
    }

    setUpdated(true);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col justify-center p-4 pt-safe pb-safe">
      <div className="w-full max-w-md mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className="liquid-glass liquid-glass-sheen rounded-[24px] p-6 space-y-5"
        >
          <div className="flex items-center gap-3">
            <img
              src="/icon-192.png"
              alt="Skill Share logo"
              className="h-11 w-11 rounded-2xl object-cover border border-white/20 shadow-md shrink-0"
            />
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-cyan-300/85">
                Account Recovery
              </p>
              <h1 className="font-display text-3xl text-white tracking-editorial leading-none mt-0.5">
                Set a New Password
              </h1>
            </div>
          </div>

          <p className="text-xs text-slate-300/85 leading-relaxed">
            Choose a strong new password for your Skill Share account.
          </p>

          {error && (
            <div
              role="alert"
              className="liquid-glass-inner rounded-[16px] border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-100 flex items-start gap-2"
            >
              <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {updated ? (
            <div className="space-y-4">
              <div
                role="status"
                className="liquid-glass-inner rounded-[16px] border-emerald-400/45 bg-emerald-500/15 p-3.5 text-xs text-emerald-100 flex items-start gap-2"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
                <span>
                  Your password has been updated successfully. You are now
                  signed in.
                </span>
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={clearPasswordRecovery}
                className="w-full min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-white/10"
              >
                Continue to Skill Share
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="liquid-glass-inner w-full min-h-[44px] pl-10 pr-11 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="min-h-[44px] min-w-[44px] absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="liquid-glass-inner w-full min-h-[44px] pl-10 pr-4 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
                  />
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={busy}
                type="submit"
                className="w-full min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 font-semibold text-sm transition cursor-pointer shadow-lg shadow-white/10"
              >
                {busy ? 'Updating Password...' : 'Update Password'}
              </motion.button>

              <button
                type="button"
                onClick={clearPasswordRecovery}
                className="liquid-glass-pill w-full min-h-[44px] text-slate-300 hover:text-white text-xs font-medium cursor-pointer"
              >
                Skip for now
              </button>
            </form>
          )}
        </motion.div>

        <Footer />
      </div>
    </div>
  );
};
