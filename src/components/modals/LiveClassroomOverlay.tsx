import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Play,
  Radio,
  Sparkles,
  UserMinus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generateMeetingUrl } from '../../lib/video';
import type { SessionRecord } from '../../types/database';
import { Avatar } from '../ui/Avatar';
import { ResponsiveSheet } from '../ui/ResponsiveSheet';
import { LiveSessionChatPanel } from './LiveSessionChatPanel';
import { ModerationModal, type ModerationActionMode } from './ModerationModal';

function formatStopwatch(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0
    ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
    : `${pad(mins)}:${pad(secs)}`;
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
    getSessionParticipants,
  } = useApp();

  const prefersReducedMotion = useReducedMotion();
  const session =
    sessions.find((s) => s.id === activeClassroomSessionId) || null;

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [settling, setSettling] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [unreadChat, setUnreadChat] = useState(0);
  const [modState, setModState] = useState<{
    session: SessionRecord;
    mode: ModerationActionMode;
    targetLearnerId?: string;
  } | null>(null);

  useEffect(() => {
    if (!session) {
      setElapsedSeconds(0);
      setMobileChatOpen(false);
      setUnreadChat(0);
      return;
    }

    const computeElapsed = () => {
      if (!session.started_at) return 0;
      return Math.max(
        0,
        Math.floor(
          (Date.now() - new Date(session.started_at).getTime()) / 1000
        )
      );
    };

    setElapsedSeconds(computeElapsed());
    if (!session.started_at) return;

    const timer = setInterval(() => {
      setElapsedSeconds(computeElapsed());
    }, 1000);

    return () => clearInterval(timer);
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobileChatOpen) setMobileChatOpen(false);
        else setActiveClassroomSessionId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileChatOpen, session, setActiveClassroomSessionId]);

  if (!session || !currentUser) return null;

  const isTeacher = session.teacher_id === currentUser.id;
  const teacherProfile = getPeerProfile(session.teacher_id);
  const participants = getSessionParticipants(session.id).filter(
    (p) => p.status === 'joined'
  );
  const primaryPeer = getPeerProfile(
    isTeacher ? participants[0]?.learner_id || session.learner_id : session.teacher_id
  );

  const elapsedMins = session.started_at
    ? Math.max(1, Math.ceil(elapsedSeconds / 60))
    : session.estimated_mins;

  const baseRate = Math.min(
    Number((session.estimated_mins / 30).toFixed(2)),
    Number((elapsedMins / 30).toFixed(2))
  );
  const bonusRate = elapsedMins >= 5 ? baseRate : 0;
  const tutorProjectedPayout = Number((baseRate + bonusRate).toFixed(2));
  const learnerSeatHeld =
    participants.find((p) => p.learner_id === currentUser.id)?.credits_held ??
    Number((session.estimated_mins / 30).toFixed(2));
  const projectedRefund = Math.max(
    0,
    Number((learnerSeatHeld - baseRate).toFixed(2))
  );

  const meetingHref =
    session.meeting_url || generateMeetingUrl(session.id);

  const handleComplete = async () => {
    setSettling(true);
    await completeSession(session.id, elapsedMins);
    setSettling(false);
  };

  return (
    <>
      <AnimatePresence>
        <motion.div
          key="live-classroom-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 flex items-end lg:items-center justify-center p-0 lg:p-4"
          onClick={() => setActiveClassroomSessionId(null)}
        >
          <motion.div
            key="live-classroom-workspace"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 36, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 36, scale: 0.98 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.15 }
                : { type: 'spring', stiffness: 400, damping: 28 }
            }
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Live Classroom Companion"
            className="liquid-glass liquid-glass-sheen w-full lg:max-w-4xl rounded-t-3xl lg:rounded-3xl p-5 pb-safe max-h-[92dvh] overflow-y-auto"
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/25 lg:hidden" />

            {/* Workspace Header */}
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="liquid-glass-pill inline-flex items-center gap-1.5 px-2.5 py-1 border-emerald-400/35 text-emerald-200 text-[11px] font-semibold">
                    <Radio className="h-3.5 w-3.5 animate-pulse" />
                    {session.started_at ? 'In Progress' : 'Ready'}
                  </span>
                  <span className="liquid-glass-pill px-2.5 py-1 text-[11px] font-semibold text-amber-200 inline-flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    2× Credits for Teaching
                  </span>
                  <span className="text-xs font-mono text-slate-300 tabular-nums inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {participants.length} / {session.max_learners} seats filled
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white mt-2 leading-tight">
                  {session.skill_name}
                </h2>
                <p className="text-xs text-slate-300/80 mt-0.5">
                  {isTeacher
                    ? `Tutoring ${participants.length} learner${participants.length === 1 ? '' : 's'}`
                    : `Tutor: ${teacherProfile?.name || primaryPeer?.name || 'Mentor'}`}
                </p>
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setActiveClassroomSessionId(null)}
                aria-label="Close live classroom"
                className="min-h-[44px] min-w-[44px] -mt-1 -mr-1 rounded-2xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>

            {/* Responsive Split: Classroom Companion (Left) + Docked Glass Chat Panel (Right on lg+) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 space-y-4">
                {/* Real-Time Elapsed Stopwatch */}
                <div className="liquid-glass-inner rounded-[22px] p-5 text-center space-y-2">
                  <p className="text-[11px] font-mono uppercase tracking-widest text-slate-300/80">
                    Elapsed Class Timer
                  </p>
                  <div className="text-4xl font-mono font-bold tracking-wider text-white tabular-nums">
                    {formatStopwatch(elapsedSeconds)}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-200 pt-1 tabular-nums">
                    {isTeacher ? (
                      <>
                        <span>
                          Base (1×):{' '}
                          <strong className="text-stone-100">
                            {baseRate.toFixed(2)} cr
                          </strong>
                        </span>
                        <span>+</span>
                        <span>
                          Bonus (1×):{' '}
                          <strong className="text-amber-200">
                            {bonusRate.toFixed(2)} cr
                          </strong>
                        </span>
                        <span>=</span>
                        <span>
                          Total (2×):{' '}
                          <strong className="text-emerald-300">
                            {tutorProjectedPayout.toFixed(2)} cr
                          </strong>
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          Accrued (1×):{' '}
                          <strong className="text-amber-200">
                            {baseRate.toFixed(2)} cr
                          </strong>
                        </span>
                        <span>•</span>
                        <span>
                          Refundable:{' '}
                          <strong className="text-emerald-300">
                            {projectedRefund.toFixed(2)} cr
                          </strong>
                        </span>
                      </>
                    )}
                  </div>
                  {isTeacher && elapsedMins < 5 && (
                    <p className="text-[11px] text-amber-200/85">
                      Teach at least 5 minutes to unlock the 1× Teaching Bonus (2× total).
                    </p>
                  )}
                </div>

                {/* No-Login Jitsi / Custom Video Launcher */}
                <div className="liquid-glass-inner rounded-[18px] p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Video className="h-3.5 w-3.5 text-emerald-300" />
                      No-Login Live Video Room
                    </p>
                    <p className="text-[11px] text-slate-300/75 truncate mt-0.5">
                      {meetingHref}
                    </p>
                  </div>
                  <a
                    href={meetingHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-glass-pill min-h-[44px] px-4 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                  >
                    Join Call
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* Start / Settle Controls */}
                <div className="flex flex-wrap gap-2.5">
                  {!session.started_at ? (
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => startLiveClass(session.id)}
                      className="flex-1 min-h-[44px] px-4 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-emerald-400/20"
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
                      className="flex-1 min-h-[44px] px-4 rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-white/10"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {settling
                        ? 'Settling Credits...'
                        : isTeacher
                          ? `Finish & Earn ${tutorProjectedPayout.toFixed(2)} cr (2×)`
                          : `Finish & Settle (${elapsedMins}m → ${baseRate.toFixed(2)} cr)`}
                    </motion.button>
                  )}

                  {/* Mobile Floating "Chat" Pill with Unread Badge (< lg) */}
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => {
                      setUnreadChat(0);
                      setMobileChatOpen(true);
                    }}
                    className="lg:hidden liquid-glass-pill min-h-[44px] px-4 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <MessageSquare className="h-4 w-4 text-amber-200" />
                    <span>Chat</span>
                    {unreadChat > 0 && (
                      <span className="px-1.5 min-w-[18px] h-[18px] rounded-full bg-amber-200 text-slate-950 text-[10px] font-bold tabular-nums flex items-center justify-center">
                        {unreadChat}
                      </span>
                    )}
                  </motion.button>
                </div>

                {/* Enrolled Learners & Per-Learner Teacher Moderation */}
                <div className="liquid-glass-inner rounded-[18px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      Class Participants ({participants.length} / {session.max_learners})
                    </span>
                    {isTeacher && (
                      <span className="text-[11px] text-slate-400">
                        Per-learner safety controls
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    {participants.map((part) => {
                      const learnerProfile = getPeerProfile(part.learner_id);
                      return (
                        <div
                          key={part.id}
                          className="flex items-center justify-between gap-2 rounded-2xl bg-slate-900/80 border border-white/10 p-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar
                              name={learnerProfile?.name || 'Learner'}
                              avatarUrl={learnerProfile?.avatar_url}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">
                                {learnerProfile?.name || 'Peer Learner'}
                              </p>
                              <p className="text-[11px] text-slate-400 tabular-nums">
                                Escrowed: {part.credits_held.toFixed(2)} cr
                              </p>
                            </div>
                          </div>

                          {isTeacher && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <motion.button
                                whileTap={{ scale: 0.96 }}
                                type="button"
                                onClick={() =>
                                  setModState({
                                    session,
                                    mode: 'remove',
                                    targetLearnerId: part.learner_id,
                                  })
                                }
                                title="Remove from class"
                                aria-label={`Remove ${learnerProfile?.name || 'learner'} from class`}
                                className="min-h-[44px] min-w-[44px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-200 flex items-center justify-center cursor-pointer"
                              >
                                <UserMinus className="h-4 w-4" />
                              </motion.button>
                              <motion.button
                                whileTap={{ scale: 0.96 }}
                                type="button"
                                onClick={() =>
                                  setModState({
                                    session,
                                    mode: 'block',
                                    targetLearnerId: part.learner_id,
                                  })
                                }
                                title="Permanent block"
                                aria-label={`Permanently block ${learnerProfile?.name || 'learner'}`}
                                className="min-h-[44px] min-w-[44px] rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 flex items-center justify-center cursor-pointer"
                              >
                                <Ban className="h-4 w-4" />
                              </motion.button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Desktop Docked Right-Hand Glass Side Panel (lg+) */}
              <div className="hidden lg:block lg:col-span-5 liquid-glass-inner rounded-[22px] p-4">
                <LiveSessionChatPanel sessionId={session.id} />
              </div>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>

      {/* Mobile Collapsible Liquid Glass Bottom-Sheet Chat (< lg) */}
      <ResponsiveSheet
        open={mobileChatOpen}
        onClose={() => setMobileChatOpen(false)}
        title="Live Class Chat"
        subtitle={`${session.skill_name} • ${participants.length} / ${session.max_learners} seats`}
      >
        <LiveSessionChatPanel
          sessionId={session.id}
          onNewUnreadMessage={() => {
            if (!mobileChatOpen) setUnreadChat((c) => c + 1);
          }}
        />
      </ResponsiveSheet>

      {modState && (
        <ModerationModal
          session={modState.session}
          mode={modState.mode}
          targetLearnerId={modState.targetLearnerId}
          elapsedMins={elapsedMins}
          onClose={() => setModState(null)}
        />
      )}
    </>
  );
};
