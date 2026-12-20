import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Ban, ShieldAlert, UserMinus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { SessionRecord } from '../../types/database';
import { ResponsiveSheet } from '../ui/ResponsiveSheet';

export type ModerationActionMode = 'remove' | 'block';

interface ModerationModalProps {
  session: SessionRecord | null;
  mode: ModerationActionMode;
  elapsedMins?: number;
  targetLearnerId?: string;
  onClose: () => void;
}

const REMOVE_REASONS = [
  'Schedule conflict / cannot attend',
  'Skill mismatch with session goals',
  'Disruptive or off-topic behavior',
  'Technical or audio issues',
];

const BLOCK_CATEGORIES = [
  'Harassment or disrespect',
  'Repeated no-shows',
  'Spam or solicitation',
  'Safety policy violation',
];

export const ModerationModal: React.FC<ModerationModalProps> = ({
  session,
  mode,
  elapsedMins = 0,
  targetLearnerId,
  onClose,
}) => {
  const {
    removeLearnerFromClass,
    blockLearner,
    getPeerProfile,
    getSessionParticipants,
  } = useApp();
  const [selectedReason, setSelectedReason] = useState(
    mode === 'remove' ? REMOVE_REASONS[0] : BLOCK_CATEGORIES[0]
  );
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!session) return null;

  const resolvedLearnerId = targetLearnerId || session.learner_id;
  const learner = getPeerProfile(resolvedLearnerId);
  const participants = getSessionParticipants(session.id);
  const seat = participants.find((p) => p.learner_id === resolvedLearnerId);
  const seatCreditsHeld = seat?.credits_held ?? session.credits_held;

  const taughtMins = session.status === 'pending' ? 0 : Math.max(0, elapsedMins);
  const settledCredits =
    taughtMins > 0
      ? Math.min(seatCreditsHeld, Number((taughtMins / 30).toFixed(2)))
      : 0;
  const refundedCredits = Math.max(
    0,
    Number((seatCreditsHeld - settledCredits).toFixed(2))
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    if (mode === 'remove') {
      const fullReason = details.trim()
        ? `${selectedReason}: ${details.trim()}`
        : selectedReason;
      const ok = await removeLearnerFromClass(
        session.id,
        fullReason,
        taughtMins,
        resolvedLearnerId
      );
      setSubmitting(false);
      if (ok) onClose();
    } else {
      const ok = await blockLearner({
        learnerId: resolvedLearnerId,
        sessionId: session.id,
        reasonCategory: selectedReason,
        reasonDetails: details.trim() || selectedReason,
      });
      setSubmitting(false);
      if (ok) onClose();
    }
  };

  return (
    <ResponsiveSheet
      open={Boolean(session)}
      onClose={onClose}
      title={
        mode === 'remove'
          ? 'Remove Learner from Class'
          : 'Permanently Block Learner'
      }
      subtitle={
        mode === 'remove'
          ? `${learner?.name || 'Learner'} • ${session.skill_name}`
          : `Block ${learner?.name || 'Learner'} across profiles, bookings & chat`
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="liquid-glass-inner rounded-[18px] bg-rose-500/15 border-rose-400/35 p-3.5 text-xs text-rose-100 flex items-start gap-2.5">
          {mode === 'remove' ? (
            <UserMinus className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            {mode === 'remove' ? (
              <>
                <p className="font-semibold">Proportional Settlement</p>
                <p className="text-rose-200/85 tabular-nums">
                  Taught: <strong>{taughtMins}m</strong> ({settledCredits.toFixed(2)} cr settled from seat).
                  Remaining <strong>{refundedCredits.toFixed(2)} cr</strong> auto-refunded to learner without interrupting other participants.
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold">Permanent Safety Action</p>
                <p className="text-rose-200/85">
                  Hides your profile from this learner, blocks chat and bookings, cancels all pending sessions with a 100% refund, and flags accounts accumulating 3+ blocks.
                </p>
              </>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-200 mb-2">
            Mandatory Reason
          </label>
          <div className="grid grid-cols-1 gap-2">
            {(mode === 'remove' ? REMOVE_REASONS : BLOCK_CATEGORIES).map(
              (reason) => (
                <motion.button
                  key={reason}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => setSelectedReason(reason)}
                  className={`liquid-glass-inner min-h-[44px] px-3.5 rounded-[16px] text-left text-xs font-medium transition cursor-pointer ${
                    selectedReason === reason
                      ? 'bg-rose-500/25 border-rose-300/60 text-white'
                      : 'text-slate-200 hover:bg-white/[0.08]'
                  }`}
                >
                  {reason}
                </motion.button>
              )
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-200 mb-1.5">
            {mode === 'block'
              ? 'Documented Incident Details (Required)'
              : 'Additional Note (Optional)'}
          </label>
          <textarea
            rows={2}
            required={mode === 'block'}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Provide brief context for the moderation log..."
            className="liquid-glass-inner w-full p-3.5 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
          />
        </div>

        <div className="flex gap-2.5">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onClose}
            className="liquid-glass-pill min-h-[44px] px-5 text-slate-200 text-sm font-medium cursor-pointer"
          >
            Cancel
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={submitting}
            type="submit"
            className="flex-1 min-h-[44px] rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-rose-500/25"
          >
            {mode === 'block' ? (
              <Ban className="h-4 w-4" />
            ) : (
              <UserMinus className="h-4 w-4" />
            )}
            {submitting
              ? 'Applying...'
              : mode === 'block'
                ? 'Confirm Permanent Block'
                : 'Confirm Removal'}
          </motion.button>
        </div>
      </form>
    </ResponsiveSheet>
  );
};
