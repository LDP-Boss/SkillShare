import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  Play,
  Radio,
  UserMinus,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../ui/Avatar';
import { ResponsiveSheet } from '../ui/ResponsiveSheet';
import { ModerationModal, type ModerationActionMode } from './ModerationModal';

function formatStopwatch(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export const LiveClassroomOverlay: React.FC = () => {
  const {
    currentUser,
    sessions,
    activeClassroomSessionId,
    setActiveClassroomSessionId,
    startLiveClass,
    completeSession,
    getPeerProfile,
  } = useApp();

  const session = sessions.find((s) => s.id === activeClassroomSessionId) || null;
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [settling, setSettling] = useState(false);
  const [modMode, setModMode] = useState<ModerationActionMode | null>(null);

  useEffect(() => {
    if (!session) {
      setElapsedSeconds(0);
      return;
    }

    const computeElapsed = () => {
      if (!session.started_at) return 0;
      return Math.max(
        0,
        Math.floor((Date.now() - new Date(session.started_at).getTime()) / 1000)
      );
    };

    setElapsedSeconds(computeElapsed());
    if (!session.started_at) return;

    const timer = setInterval(() => {
      setElapsedSeconds(computeElapsed());
    }, 1000);

    return () => clearInterval(timer);
  }, [session]);

  if (!session || !currentUser) return null;

  const isTeacher = session.teacher_id === currentUser.id;
  const peer = getPeerProfile(isTeacher ? session.learner_id : session.teacher_id);

  const elapsedMins = session.started_at
    ? Math.max(1, Math.ceil(elapsedSeconds / 60))
    : session.estimated_mins;
  const accruedCredits = Math.min(
    session.credits_held,
    Number((elapsedMins / 30).toFixed(2))
  );
  const projectedRefund = Math.max(
    0,
    Number((session.credits_held - accruedCredits).toFixed(2))
  );

  const handleComplete = async () => {
    setSettling(true);
    await completeSession(session.id, elapsedMins);
    setSettling(false);
  };

  return (
    <>
      <ResponsiveSheet
        open={Boolean(session)}
        onClose={() => setActiveClassroomSessionId(null)}
        title="Live Classroom Companion"
        subtitle={`${session.skill_name} • ${isTeacher ? 'Teaching' : 'Learning'} with ${peer?.name || 'Peer'}`}
      >
        <div className="space-y-4">
          <div className="liquid-glass-inner flex items-center justify-between gap-3 p-3 rounded-[18px]">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar name={peer?.name || 'Peer'} avatarUrl={peer?.avatar_url} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {peer?.name || 'Peer Member'}
                </p>
                <p className="text-xs text-slate-300/80 tabular-nums">
                  Escrowed: {session.credits_held.toFixed(2)} cr ({session.estimated_mins}m)
                </p>
              </div>
            </div>
            <span className="liquid-glass-pill inline-flex items-center gap-1.5 px-3 py-1 border-emerald-400/35 text-emerald-200 text-xs font-semibold shrink-0">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              {session.started_at ? 'In Progress' : 'Ready'}
            </span>
          </div>

          <div className="liquid-glass-inner rounded-[22px] p-5 text-center space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-widest text-slate-300/80">
              Elapsed Class Timer
            </p>
            <div className="text-4xl font-mono font-bold tracking-wider text-white tabular-nums">
              {formatStopwatch(elapsedSeconds)}
            </div>
            <div className="flex items-center justify-center gap-4 text-xs text-slate-200 pt-1 tabular-nums">
              <span>
                Accrued:{' '}
                <strong className="text-cyan-300">
                  {accruedCredits.toFixed(2)} cr
                </strong>
              </span>
              <span>•</span>
              <span>
                Refundable:{' '}
                <strong className="text-emerald-300">
                  {projectedRefund.toFixed(2)} cr
                </strong>
              </span>
            </div>
          </div>

          <div className="liquid-glass-inner rounded-[18px] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Video className="h-3.5 w-3.5 text-cyan-300" />
                External Video Room
              </p>
              <p className="text-[11px] text-slate-300/75 truncate mt-0.5">
                {session.meeting_url || 'https://meet.jit.si/SkillShare-Room'}
              </p>
            </div>
            <a
              href={session.meeting_url || 'https://meet.jit.si/SkillShare-Room'}
              target="_blank"
              rel="noopener noreferrer"
              className="liquid-glass-pill min-h-[44px] px-4 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              Join Call
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {!session.started_at ? (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => startLiveClass(session.id)}
              className="w-full min-h-[44px] rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-emerald-400/20"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Live Stopwatch
            </motion.button>
          ) : (
            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={settling}
              type="button"
              onClick={handleComplete}
              className="w-full min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-white/10"
            >
              <CheckCircle2 className="h-4 w-4" />
              {settling
                ? 'Settling Escrow...'
                : `Finish & Settle (${elapsedMins}m → ${accruedCredits.toFixed(2)} cr)`}
            </motion.button>
          )}

          {isTeacher && (
            <div className="pt-2 border-t border-white/12 grid grid-cols-2 gap-2.5">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setModMode('remove')}
                className="liquid-glass-pill min-h-[44px] px-3 border-amber-400/35 text-amber-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UserMinus className="h-3.5 w-3.5" />
                Remove from Class
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setModMode('block')}
                className="liquid-glass-pill min-h-[44px] px-3 border-rose-400/40 text-rose-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Ban className="h-3.5 w-3.5" />
                Permanent Block
              </motion.button>
            </div>
          )}
        </div>
      </ResponsiveSheet>

      {modMode && (
        <ModerationModal
          session={session}
          mode={modMode}
          elapsedMins={elapsedMins}
          onClose={() => setModMode(null)}
        />
      )}
    </>
  );
};
