import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  CalendarPlus,
  Clock,
  MessageSquare,
  Search,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SKILL_CATEGORIES } from '../lib/recommendations';
import type { MentorWithSkills } from '../types/database';
import { Avatar } from '../components/ui/Avatar';
import { BookingModal } from '../components/modals/BookingModal';

export const DiscoverView: React.FC = () => {
  const {
    currentUser,
    mentors,
    sessions,
    recommendations,
    openChatWithPeer,
    getSessionParticipants,
    getPeerProfile,
    bookSession,
  } = useApp();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null);
  const [bookingTarget, setBookingTarget] = useState<{
    mentor: MentorWithSkills;
    skill?: string;
  } | null>(null);

  const openGroupSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions
      .filter((s) => {
        if (s.status !== 'pending' && s.status !== 'confirmed') return false;
        if (s.teacher_id === currentUser?.id) return false;
        if ((s.max_learners || 1) <= 1) return false;
        const participants = getSessionParticipants(s.id);
        const activeSeats = participants.filter((p) => p.status === 'joined');
        const alreadyJoined = activeSeats.some(
          (p) => p.learner_id === currentUser?.id
        );
        if (alreadyJoined) return false;
        if (activeSeats.length >= (s.max_learners || 5)) return false;

        const teacher = getPeerProfile(s.teacher_id);
        if (!q) return true;
        return (
          s.skill_name.toLowerCase().includes(q) ||
          Boolean(teacher?.name.toLowerCase().includes(q))
        );
      })
      .map((s) => {
        const activeCount = getSessionParticipants(s.id).filter(
          (p) => p.status === 'joined'
        ).length;
        return {
          session: s,
          teacher: getPeerProfile(s.teacher_id),
          filledSeats: activeCount,
          maxSeats: s.max_learners || 5,
        };
      });
  }, [currentUser?.id, getPeerProfile, getSessionParticipants, query, sessions]);

  const handleJoinGroupSeat = async (sessionId: string) => {
    const target = openGroupSessions.find((g) => g.session.id === sessionId);
    if (!target) return;
    setJoiningSessionId(sessionId);
    await bookSession({
      teacherId: target.session.teacher_id,
      skillName: target.session.skill_name,
      scheduledAt: target.session.scheduled_at,
      estimatedMins: target.session.estimated_mins,
      meetingUrl: target.session.meeting_url || '',
      sessionId: target.session.id,
      maxLearners: target.maxSeats,
    });
    setJoiningSessionId(null);
  };

  const filteredMentors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mentors
      .filter((m) => m.id !== currentUser?.id)
      .filter((mentor) => {
        const matchesCat =
          selectedCategory === 'All' ||
          mentor.skills.some((s) => s.category === selectedCategory);
        if (!matchesCat) return false;
        if (!q) return true;
        return (
          mentor.name.toLowerCase().includes(q) ||
          mentor.bio.toLowerCase().includes(q) ||
          mentor.skills.some(
            (s) =>
              s.skill_name.toLowerCase().includes(q) ||
              s.category.toLowerCase().includes(q)
          )
        );
      });
  }, [currentUser?.id, mentors, query, selectedCategory]);

  return (
    <div className="space-y-8">
      <section className="space-y-4 pt-2">
        <div className="space-y-1.5 text-left">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan-300/85">
            Live Directory
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-white tracking-editorial leading-[1.02]">
            Find a peer mentor
          </h1>
          <p className="text-sm text-slate-300/80 max-w-xl">
            Book flexible 1-on-1 or small-group sessions from 10 to 180 minutes.
            Credits are reserved at booking and paid only for minutes taught.
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills, mentors, or topics..."
              className="liquid-glass-inner w-full min-h-[44px] pl-11 pr-4 rounded-[18px] text-sm text-white placeholder:text-slate-400/75"
            />
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {['All', ...SKILL_CATEGORIES].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <motion.button
                key={cat}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[44px] px-4 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  active
                    ? 'liquid-glass-pill-active text-white font-semibold'
                    : 'liquid-glass-pill text-slate-200/85'
                }`}
              >
                {cat}
              </motion.button>
            );
          })}
        </div>
      </section>

      {recommendations.length > 0 && (
        <section
          aria-label="Recommended Next Steps"
          className="space-y-4 md:max-w-3xl md:mx-auto lg:max-w-none"
        >
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-emerald-300/90 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Recommended Next Steps
              </p>
              <h2 className="font-display text-2xl sm:text-3xl text-white tracking-editorial mt-0.5">
                Build on your momentum
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((rec) => (
              <div
                key={rec.triggerTopic}
                className="bg-slate-900/80 border border-white/10 rounded-[24px] p-5 space-y-4 shadow-lg shadow-black/25"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
                      {rec.completedCount} completed sessions in{' '}
                      {rec.triggerTopic}
                    </span>
                    <h3 className="text-base font-semibold text-white mt-1">
                      Suggested follow-up sub-skills
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {rec.suggestedSkills.map((sub) => (
                    <motion.button
                      key={sub}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => setQuery(sub)}
                      className="liquid-glass-pill min-h-[36px] px-3 text-xs text-slate-100 flex items-center gap-1 cursor-pointer"
                    >
                      {sub}
                      <ArrowUpRight className="h-3 w-3 text-cyan-300" />
                    </motion.button>
                  ))}
                </div>

                {rec.mentors.length > 0 && (
                  <div className="pt-2 border-t border-white/12 space-y-2">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-slate-300/80">
                      Top-Rated Mentors
                    </p>
                    <div className="space-y-2">
                      {rec.mentors.slice(0, 2).map((mentor) => (
                        <div
                          key={mentor.id}
                          className="liquid-glass-inner flex items-center justify-between gap-3 rounded-[16px] p-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar
                              name={mentor.name}
                              avatarUrl={mentor.avatar_url}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">
                                {mentor.name}
                              </p>
                              <p className="text-[11px] text-slate-300/80 tabular-nums">
                                ★ {mentor.avg_rating.toFixed(1)} by{' '}
                                {mentor.review_count} users
                              </p>
                            </div>
                          </div>

                          <motion.button
                            whileTap={{ scale: 0.97 }}
                            type="button"
                            onClick={() => setBookingTarget({ mentor })}
                            className="min-h-[44px] px-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 text-xs font-semibold shrink-0 cursor-pointer shadow-md shadow-white/10"
                          >
                            Book
                          </motion.button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {openGroupSessions.length > 0 && (
        <section
          aria-label="Open Group Classes"
          className="space-y-3 md:max-w-3xl md:mx-auto lg:max-w-none"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-slate-300/80">
            <span className="font-mono uppercase tracking-wider flex items-center gap-1.5 text-amber-200">
              <Users className="h-3.5 w-3.5" />
              Open Group Classes ({openGroupSessions.length})
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {openGroupSessions.map(
              ({ session, teacher, filledSeats, maxSeats }) => {
                const escrowCost = Number(
                  (session.estimated_mins / 30).toFixed(2)
                );
                const when = new Date(session.scheduled_at).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const busy = joiningSessionId === session.id;
                return (
                  <article
                    key={session.id}
                    className="bg-slate-900/80 border border-white/10 rounded-[24px] p-5 flex flex-col justify-between gap-4 shadow-lg shadow-black/25"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-300/12 border border-amber-300/25 text-[11px] font-mono text-amber-100 tabular-nums">
                          <Users className="h-3 w-3" />
                          {filledSeats} / {maxSeats} seats filled
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-400/10 border border-emerald-300/20 text-[10px] font-mono text-emerald-200">
                          2× Credits for Teaching
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-semibold text-white">
                          {session.skill_name}
                        </h3>
                        <p className="text-xs text-slate-300/80 mt-0.5 flex items-center gap-1.5 tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {when} · {session.estimated_mins}m
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 pt-1">
                        <Avatar
                          name={teacher?.name || 'Mentor'}
                          avatarUrl={teacher?.avatar_url}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate">
                            Hosted by {teacher?.name || 'Peer Mentor'}
                          </p>
                          {teacher && (
                            <p className="text-[11px] text-amber-200/90 tabular-nums">
                              ★ {teacher.avg_rating.toFixed(1)} by{' '}
                              {teacher.review_count} users
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      disabled={busy}
                      onClick={() => handleJoinGroupSeat(session.id)}
                      className="min-h-[44px] w-full px-3.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-lg shadow-white/10 tabular-nums disabled:opacity-60"
                    >
                      <Users className="h-3.5 w-3.5" />
                      {busy
                        ? 'Joining Seat...'
                        : `Join Seat (${escrowCost.toFixed(2)} cr)`}
                    </motion.button>
                  </article>
                );
              }
            )}
          </div>
        </section>
      )}

      <section className="space-y-3 md:max-w-3xl md:mx-auto lg:max-w-none">
        <div className="flex items-center justify-between text-xs text-slate-300/80">
          <span className="font-mono uppercase tracking-wider">
            Available Mentors ({filteredMentors.length})
          </span>
        </div>

        {filteredMentors.length === 0 ? (
          <div className="bg-slate-900/80 border border-white/10 rounded-[24px] p-8 text-left space-y-2">
            <h3 className="text-base font-semibold text-white">
              No mentors match this filter
            </h3>
            <p className="text-sm text-slate-300/80">
              Try clearing your search query or switching back to all categories.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMentors.map((mentor) => (
              <article
                key={mentor.id}
                className="bg-slate-900/80 border border-white/10 rounded-[24px] p-5 flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5 shadow-lg shadow-black/25"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start gap-3">
                    <Avatar
                      name={mentor.name}
                      avatarUrl={mentor.avatar_url}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-white truncate">
                        {mentor.name}
                      </h3>
                      <p className="text-xs text-amber-200 flex items-center gap-1 tabular-nums mt-0.5">
                        <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                        <span>
                          {mentor.avg_rating.toFixed(1)} by {mentor.review_count}{' '}
                          users
                        </span>
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-200/85 leading-relaxed line-clamp-3">
                    {mentor.bio || 'Peer mentor sharing practical hands-on sessions.'}
                  </p>

                  <div className="space-y-1.5">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Skills Taught
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {mentor.skills.map((skill) => (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() =>
                            setBookingTarget({
                              mentor,
                              skill: skill.skill_name,
                            })
                          }
                          className="liquid-glass-inner px-2.5 py-1 rounded-xl hover:bg-white/[0.08] text-[11px] text-slate-100 text-left cursor-pointer"
                        >
                          <span className="font-medium">{skill.skill_name}</span>
                          <span className="text-slate-300/75">
                            {' '}
                            · {skill.experience_level}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/12 flex items-center gap-2">
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => setBookingTarget({ mentor })}
                    className="flex-1 min-h-[44px] px-3 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-lg shadow-white/10"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Book Class
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => openChatWithPeer(mentor.id)}
                    aria-label={`Message ${mentor.name}`}
                    className="liquid-glass-pill min-h-[44px] min-w-[44px] px-3 text-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <MessageSquare className="h-4 w-4" />
                  </motion.button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <BookingModal
        mentor={bookingTarget?.mentor || null}
        initialSkill={bookingTarget?.skill}
        onClose={() => setBookingTarget(null)}
      />
    </div>
  );
};
