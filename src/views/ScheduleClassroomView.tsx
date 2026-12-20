import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Ban,
  CalendarClock,
  Check,
  ExternalLink,
  Link2,
  MessageSquare,
  Play,
  UserMinus,
  Users,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SessionRecord } from '../types/database';
import { Avatar } from '../components/ui/Avatar';
import {
  ModerationModal,
  type ModerationActionMode,
} from '../components/modals/ModerationModal';

type ScheduleFilter = 'upcoming' | 'requests' | 'history';

const STATUS_BADGE: Record<SessionRecord['status'], string> = {
  pending: 'bg-amber-500/20 text-amber-100 border-amber-300/35',
  confirmed: 'bg-emerald-500/20 text-emerald-100 border-emerald-300/35',
  completed: 'bg-white/[0.08] text-slate-100 border-white/20',
  removed_by_teacher: 'bg-rose-500/20 text-rose-100 border-rose-300/35',
  cancelled: 'bg-white/[0.05] text-slate-300 border-white/12',
};

export const ScheduleClassroomView: React.FC = () => {
  const {
    currentUser,
    sessions,
    confirmSession,
    startLiveClass,
    cancelSessionWithRefund,
    openChatWithPeer,
    getPeerProfile,
    getSessionParticipants,
  } = useApp();

  const [filter, setFilter] = useState<ScheduleFilter>('upcoming');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [meetingLinkDrafts, setMeetingLinkDrafts] = useState<
    Record<string, string>
  >({});
  const [modState, setModState] = useState<{
    session: SessionRecord;
    mode: ModerationActionMode;
    targetLearnerId?: string;
  } | null>(null);

  const handleConfirmCancel = async (sessionId: string) => {
    setCancellingId(sessionId);
    await cancelSessionWithRefund(sessionId);
    setCancellingId(null);
    setConfirmCancelId(null);
  };

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (filter === 'upcoming') return s.status === 'confirmed';
      if (filter === 'requests') return s.status === 'pending';
      return (
        s.status === 'completed' ||
        s.status === 'removed_by_teacher' ||
        s.status === 'cancelled'
      );
    });
  }, [filter, sessions]);

  const counts = useMemo(
    () => ({
      upcoming: sessions.filter((s) => s.status === 'confirmed').length,
      requests: sessions.filter((s) => s.status === 'pending').length,
      history: sessions.filter((s) =>
        ['completed', 'removed_by_teacher', 'cancelled'].includes(s.status)
      ).length,
    }),
    [sessions]
  );

  return (
    <div className="space-y-6">
      <section className="space-y-4 pt-2">
        <div className="space-y-1.5 text-left">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan-300/85">
            Your Classes
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-white tracking-editorial leading-[1.02]">
            Schedule & Live Rooms
          </h1>
          <p className="text-sm text-slate-300/80 max-w-xl">
            Manage requests, open your live class timer alongside your video
            link, and pay only for minutes taught.
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-2">
          {(
            [
              { id: 'upcoming', label: `Confirmed (${counts.upcoming})` },
              { id: 'requests', label: `Pending (${counts.requests})` },
              { id: 'history', label: `History (${counts.history})` },
            ] as const
          ).map((tab) => (
            <motion.button
              key={tab.id}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[44px] px-4 text-xs font-medium cursor-pointer ${
                filter === tab.id
                  ? 'liquid-glass-pill-active text-white font-semibold'
                  : 'liquid-glass-pill text-slate-200/85'
              }`}
            >
              {tab.label}
            </motion.button>
          ))}
        </div>
      </section>

      {filteredSessions.length === 0 ? (
        <div className="bg-slate-900/80 border border-white/10 rounded-[24px] p-8 text-left space-y-2">
          <CalendarClock className="h-5 w-5 text-slate-300" />
          <h2 className="text-base font-semibold text-white">
            No {filter} sessions
          </h2>
          <p className="text-sm text-slate-300/80">
            Book a mentor from Discover or wait for learners to request one of
            your teachable skills.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSessions.map((session) => {
            const isTeacher = session.teacher_id === currentUser?.id;
            const peerId = isTeacher ? session.learner_id : session.teacher_id;
            const peer = getPeerProfile(peerId);
            const participants = getSessionParticipants(session.id);
            const activeParticipants = participants.filter(
              (p) =>
                p.status !== 'removed_by_teacher' && p.status !== 'cancelled'
            );
            const filledSeats = activeParticipants.length || 1;
            const maxSeats = session.max_learners || 5;
            const mySeat = participants.find(
              (p) => p.learner_id === currentUser?.id
            );
            const firstActiveLearnerId =
              activeParticipants[0]?.learner_id || session.learner_id;

            const dateStr = new Date(session.scheduled_at).toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            const displayedEscrow = isTeacher
              ? session.credits_held
              : (mySeat?.credits_held ?? session.credits_held);
            const displayedSettled = isTeacher
              ? session.credits_transferred
              : (mySeat?.credits_transferred ?? session.credits_transferred);

            return (
              <article
                key={session.id}
                className="bg-slate-900/80 border border-white/10 rounded-[24px] p-5 flex flex-col justify-between gap-4 shadow-lg shadow-black/25"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        name={peer?.name || 'Peer'}
                        avatarUrl={peer?.avatar_url}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-300/75">
                            {isTeacher ? 'Teaching' : 'Learning'}
                          </p>
                          {isTeacher && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-400/12 border border-emerald-300/25 text-[10px] font-mono text-emerald-200">
                              2× Credits for Teaching
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-white truncate">
                          {session.skill_name}
                        </h3>
                        <p className="text-xs text-slate-300/80 truncate">
                          with {peer?.name || 'Peer Member'} · {dateStr}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-mono uppercase tracking-wider shrink-0 backdrop-blur-md ${
                        STATUS_BADGE[session.status]
                      }`}
                    >
                      {session.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {maxSeats > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-white/[0.04] border border-white/10 px-3 py-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-amber-100 font-mono tabular-nums">
                        <Users className="h-3.5 w-3.5 text-amber-300" />
                        {filledSeats} / {maxSeats} seats filled
                      </span>
                      {activeParticipants.length > 1 && (
                        <div className="flex items-center -space-x-2">
                          {activeParticipants.slice(0, 4).map((seat) => {
                            const member = getPeerProfile(seat.learner_id);
                            return (
                              <Avatar
                                key={seat.id}
                                name={member?.name || 'Learner'}
                                avatarUrl={member?.avatar_url}
                                size="sm"
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="liquid-glass-inner grid grid-cols-3 gap-2 rounded-[16px] p-3 text-xs tabular-nums">
                    <div>
                      <p className="text-[10px] font-mono uppercase text-slate-400">
                        Duration
                      </p>
                      <p className="text-white font-semibold mt-0.5">
                        {session.actual_mins !== null
                          ? `${session.actual_mins}m / ${session.estimated_mins}m`
                          : `${session.estimated_mins}m est`}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-mono uppercase text-slate-400">
                        Reserved Credits
                      </p>
                      <p className="text-cyan-200 font-semibold mt-0.5">
                        {displayedEscrow.toFixed(2)} cr
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-mono uppercase text-slate-400">
                        Credits Paid
                      </p>
                      <p className="text-emerald-300 font-semibold mt-0.5">
                        {displayedSettled.toFixed(2)} cr
                      </p>
                    </div>
                  </div>

                  {session.status === 'pending' && isTeacher && (
                    <div className="space-y-1">
                      <label className="text-[11px] font-mono text-slate-300/80 flex items-center gap-1.5">
                        <Link2 className="h-3 w-3 text-cyan-300" />
                        Custom Meeting Link (optional — defaults to no-login Jitsi)
                      </label>
                      <input
                        type="url"
                        value={
                          meetingLinkDrafts[session.id] ??
                          session.meeting_url ??
                          ''
                        }
                        onChange={(e) =>
                          setMeetingLinkDrafts((prev) => ({
                            ...prev,
                            [session.id]: e.target.value,
                          }))
                        }
                        placeholder="https://meet.google.com/... or leave for Jitsi"
                        className="liquid-glass-inner w-full min-h-[40px] px-3 rounded-[14px] text-xs text-white placeholder:text-slate-400/70"
                      />
                    </div>
                  )}

                  {session.termination_reason && (
                    <p className="liquid-glass-inner text-xs text-rose-100 bg-rose-500/15 border-rose-400/25 rounded-[14px] px-3 py-2">
                      Note: {session.termination_reason}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-white/12 flex flex-wrap gap-2">
                  {session.status === 'pending' && isTeacher && (
                    <>
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() =>
                          confirmSession(
                            session.id,
                            meetingLinkDrafts[session.id]?.trim() || undefined
                          )
                        }
                        className="flex-1 min-h-[44px] px-3 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-white/10"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Confirm
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() =>
                          setModState({
                            session,
                            mode: 'remove',
                            targetLearnerId: firstActiveLearnerId,
                          })
                        }
                        className="liquid-glass-pill min-h-[44px] px-3.5 border-rose-400/35 text-rose-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        Decline
                      </motion.button>
                    </>
                  )}

                  {session.status === 'pending' && !isTeacher && (
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => setConfirmCancelId(session.id)}
                      className="liquid-glass-pill flex-1 min-h-[44px] px-3 border-rose-400/35 text-rose-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel Class ({displayedEscrow.toFixed(2)} cr refund)
                    </motion.button>
                  )}

                  {session.status === 'confirmed' && (
                    <>
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() => startLiveClass(session.id)}
                        className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-white/10"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        {session.started_at ? 'Open Classroom' : 'Launch Class'}
                      </motion.button>

                      {session.meeting_url && (
                        <a
                          href={session.meeting_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open external video link"
                          className="liquid-glass-pill min-h-[44px] min-w-[44px] px-3 text-slate-100 flex items-center justify-center"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}

                      {isTeacher && (
                        <>
                          <motion.button
                            whileTap={{ scale: 0.97 }}
                            type="button"
                            onClick={() =>
                              setModState({
                                session,
                                mode: 'remove',
                                targetLearnerId: firstActiveLearnerId,
                              })
                            }
                            aria-label="Remove learner from class"
                            className="liquid-glass-pill min-h-[44px] min-w-[44px] px-3 border-amber-300/35 text-amber-100 flex items-center justify-center cursor-pointer"
                          >
                            <UserMinus className="h-4 w-4" />
                          </motion.button>
                          <motion.button
                            whileTap={{ scale: 0.97 }}
                            type="button"
                            onClick={() =>
                              setModState({
                                session,
                                mode: 'block',
                                targetLearnerId: firstActiveLearnerId,
                              })
                            }
                            aria-label="Permanently block learner"
                            className="liquid-glass-pill min-h-[44px] min-w-[44px] px-3 border-rose-400/35 text-rose-100 flex items-center justify-center cursor-pointer"
                          >
                            <Ban className="h-4 w-4" />
                          </motion.button>
                        </>
                      )}

                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() => setConfirmCancelId(session.id)}
                        className="liquid-glass-pill min-h-[44px] px-3 border-rose-400/35 text-rose-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Class
                      </motion.button>
                    </>
                  )}

                  {confirmCancelId === session.id && (
                    <div className="w-full rounded-2xl bg-rose-500/15 border border-rose-400/35 p-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-rose-100">
                        Cancel this class and refund Reserved Credits?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          className="liquid-glass-pill min-h-[40px] px-3 text-xs text-slate-200 cursor-pointer"
                        >
                          Keep
                        </button>
                        <button
                          type="button"
                          disabled={cancellingId === session.id}
                          onClick={() => handleConfirmCancel(session.id)}
                          className="min-h-[40px] px-3.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                        >
                          {cancellingId === session.id
                            ? 'Refunding...'
                            : 'Confirm Cancel'}
                        </button>
                      </div>
                    </div>
                  )}

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => openChatWithPeer(peerId)}
                    aria-label="Message participant"
                    className="liquid-glass-pill min-h-[44px] min-w-[44px] px-3 text-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <MessageSquare className="h-4 w-4" />
                  </motion.button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modState && (
        <ModerationModal
          session={modState.session}
          mode={modState.mode}
          targetLearnerId={modState.targetLearnerId}
          onClose={() => setModState(null)}
        />
      )}
    </div>
  );
};
