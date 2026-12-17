import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, Clock, Link2, Wallet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { MentorWithSkills } from '../../types/database';
import { Avatar } from '../ui/Avatar';
import { ResponsiveSheet } from '../ui/ResponsiveSheet';

interface BookingModalProps {
  mentor: MentorWithSkills | null;
  initialSkill?: string;
  onClose: () => void;
}

const DURATION_PRESETS = [15, 30, 45, 60, 90];

export const BookingModal: React.FC<BookingModalProps> = ({
  mentor,
  initialSkill,
  onClose,
}) => {
  const { currentUser, bookSession, setActiveTab } = useApp();
  const [skillName, setSkillName] = useState('');
  const [estimatedMins, setEstimatedMins] = useState(45);
  const [scheduledLocal, setScheduledLocal] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!mentor) return;
    setSkillName(initialSkill || mentor.skills[0]?.skill_name || '');
    const defaultDate = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const isoLocal = new Date(
      defaultDate.getTime() - defaultDate.getTimezoneOffset() * 60000
    )
      .toISOString()
      .slice(0, 16);
    setScheduledLocal(isoLocal);
    setMeetingUrl(
      `https://meet.jit.si/SkillShare-${mentor.name.replace(/\s+/g, '')}-${Math.floor(100 + Math.random() * 900)}`
    );
  }, [mentor, initialSkill]);

  const escrowCredits = Number((estimatedMins / 30).toFixed(2));
  const hasEnough = (currentUser?.credits ?? 0) >= escrowCredits;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mentor || !skillName) return;
    setSubmitting(true);
    const ok = await bookSession({
      teacherId: mentor.id,
      skillName,
      scheduledAt: new Date(scheduledLocal).toISOString(),
      estimatedMins,
      meetingUrl,
    });
    setSubmitting(false);
    if (ok) {
      onClose();
      setActiveTab('schedule');
    }
  };

  return (
    <ResponsiveSheet
      open={Boolean(mentor)}
      onClose={onClose}
      title="Book 1-on-1 Session"
      subtitle="Credits are held in escrow and settled by actual minutes taught."
    >
      {mentor && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="liquid-glass-inner flex items-center gap-3 p-3 rounded-[18px]">
            <Avatar name={mentor.name} avatarUrl={mentor.avatar_url} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {mentor.name}
              </p>
              <p className="text-xs text-slate-300/80 tabular-nums">
                ★ {mentor.avg_rating.toFixed(1)} by {mentor.review_count} users
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-200 mb-1.5">
              Skill Topic
            </label>
            <select
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-sm text-white"
            >
              {mentor.skills.map((s) => (
                <option key={s.id} value={s.skill_name}>
                  {s.skill_name} ({s.experience_level})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-cyan-300" />
                Flexible Duration: {estimatedMins} mins
              </label>
              <span className="text-xs font-semibold text-cyan-200 tabular-nums">
                {escrowCredits.toFixed(2)} cr escrow
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {DURATION_PRESETS.map((mins) => (
                <motion.button
                  key={mins}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => setEstimatedMins(mins)}
                  className={`min-h-[44px] px-3.5 text-xs font-semibold tabular-nums transition cursor-pointer ${
                    estimatedMins === mins
                      ? 'liquid-glass-pill-active text-white'
                      : 'liquid-glass-pill text-slate-300'
                  }`}
                >
                  {mins}m
                </motion.button>
              ))}
            </div>

            <input
              type="range"
              min={10}
              max={180}
              step={5}
              value={estimatedMins}
              onChange={(e) => setEstimatedMins(Number(e.target.value))}
              className="w-full accent-cyan-300 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1 tabular-nums">
              <span>10m min</span>
              <span>Unused minutes auto-refunded</span>
              <span>180m max</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-200 mb-1.5 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-violet-300" />
              Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={scheduledLocal}
              onChange={(e) => setScheduledLocal(e.target.value)}
              className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-200 mb-1.5 flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5 text-emerald-300" />
              Meeting Link (Google Meet / Zoom / Jitsi)
            </label>
            <input
              type="url"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
              placeholder="https://meet.jit.si/..."
              className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
            />
          </div>

          <div
            className={`liquid-glass-inner rounded-[16px] p-3 text-xs flex items-center justify-between tabular-nums ${
              hasEnough
                ? 'text-slate-200'
                : 'border-rose-400/40 bg-rose-500/15 text-rose-100'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5 text-cyan-300" />
              Available: {(currentUser?.credits ?? 0).toFixed(2)} cr
            </span>
            <span className="font-semibold">
              Escrow Hold: {escrowCredits.toFixed(2)} cr
            </span>
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={submitting}
            type="submit"
            className="w-full min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 font-semibold text-sm transition cursor-pointer shadow-lg shadow-white/10"
          >
            {submitting
              ? 'Placing Escrow Hold...'
              : `Confirm Request (${escrowCredits.toFixed(2)} cr)`}
          </motion.button>
        </form>
      )}
    </ResponsiveSheet>
  );
};
