import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, Clock, Link2, Sparkles, Users, Wallet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generateMeetingUrl } from '../../lib/video';
import type { MentorWithSkills } from '../../types/database';
import { Avatar } from '../ui/Avatar';
import { ResponsiveSheet } from '../ui/ResponsiveSheet';

interface BookingModalProps {
  mentor: MentorWithSkills | null;
  initialSkill?: string;
  onClose: () => void;
}

const DURATION_PRESETS = [15, 30, 45, 60, 90];
const GROUP_SIZE_PRESETS = [1, 3, 5, 8];

export const BookingModal: React.FC<BookingModalProps> = ({
  mentor,
  initialSkill,
  onClose,
}) => {
  const { currentUser, bookSession, setActiveTab } = useApp();
  const [skillName, setSkillName] = useState('');
  const [estimatedMins, setEstimatedMins] = useState(45);
  const [maxLearners, setMaxLearners] = useState(5);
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
    setMaxLearners(5);
    setMeetingUrl(generateMeetingUrl(mentor.name));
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
      maxLearners,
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
      title="Book Skill Sharing Class"
      subtitle="Credits are reserved at booking and paid only for minutes taught."
    >
      {mentor && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="liquid-glass-inner flex items-center justify-between gap-3 p-3 rounded-[18px]">
            <div className="flex items-center gap-3 min-w-0">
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
            <span className="liquid-glass-pill px-2.5 py-1 text-[10px] font-semibold text-amber-200 inline-flex items-center gap-1 shrink-0">
              <Sparkles className="h-3 w-3" />
              2× for Teaching
            </span>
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
                <Clock className="h-3.5 w-3.5 text-amber-200" />
                Flexible Duration: {estimatedMins} mins
              </label>
              <span className="text-xs font-semibold text-amber-200 tabular-nums">
                {escrowCredits.toFixed(2)} cr reserved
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
              className="w-full accent-amber-200 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1 tabular-nums">
              <span>10m min</span>
              <span>Unused minutes auto-refunded</span>
              <span>180m max</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-emerald-300" />
                Class Seat Capacity
              </label>
              <span className="text-xs text-slate-300 tabular-nums">
                {maxLearners === 1 ? '1-on-1 Private' : `Up to ${maxLearners} learners`}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {GROUP_SIZE_PRESETS.map((cap) => (
                <motion.button
                  key={cap}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => setMaxLearners(cap)}
                  className={`min-h-[44px] px-2 text-xs font-semibold tabular-nums transition cursor-pointer ${
                    maxLearners === cap
                      ? 'liquid-glass-pill-active text-white'
                      : 'liquid-glass-pill text-slate-300'
                  }`}
                >
                  {cap === 1 ? '1-on-1' : `${cap} seats`}
                </motion.button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-200 mb-1.5 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-300" />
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
              Custom Meeting Link (Optional — No-Login Jitsi Pre-filled)
            </label>
            <input
              type="url"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
              placeholder="Paste Google Meet / Zoom or keep no-login room"
              className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-xs text-white placeholder:text-slate-400/70"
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
              <Wallet className="h-3.5 w-3.5 text-amber-200" />
              Available: {(currentUser?.credits ?? 0).toFixed(2)} cr
            </span>
            <span className="font-semibold">
              Reserved Credits: {escrowCredits.toFixed(2)} cr
            </span>
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={submitting}
            type="submit"
            className="w-full min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 font-semibold text-sm transition cursor-pointer shadow-lg shadow-white/10"
          >
            {submitting
              ? 'Reserving Credits...'
              : `Confirm Request (${escrowCredits.toFixed(2)} cr)`}
          </motion.button>
        </form>
      )}
    </ResponsiveSheet>
  );
};
