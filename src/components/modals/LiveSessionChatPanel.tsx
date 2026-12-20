import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Lock, MessageSquare, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';
import type { ChatMessage } from '../../types/database';
import { Avatar } from '../ui/Avatar';

interface PresenceMember {
  user_id: string;
  name: string;
  online_at: string;
}

interface LiveSessionChatPanelProps {
  sessionId: string;
  onNewUnreadMessage?: () => void;
}

export const LiveSessionChatPanel: React.FC<LiveSessionChatPanelProps> = ({
  sessionId,
  onNewUnreadMessage,
}) => {
  const {
    currentUser,
    isDemoMode,
    messages,
    sessions,
    getPeerProfile,
    getSessionParticipants,
    sendSessionChatMessage,
  } = useApp();

  const [sessionMessages, setSessionMessages] = useState<ChatMessage[]>([]);
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const feedRef = useRef<HTMLDivElement | null>(null);

  const session = sessions.find((s) => s.id === sessionId);
  const participants = getSessionParticipants(sessionId);

  const mySeat = participants.find((p) => p.learner_id === currentUser?.id);
  const isTeacher = session?.teacher_id === currentUser?.id;
  const isLockedOut =
    !isTeacher &&
    Boolean(mySeat) &&
    (mySeat?.status === 'removed_by_teacher' || mySeat?.status === 'cancelled');

  // Seed late-joiner history from context or Supabase
  useEffect(() => {
    const localHistory = messages.filter(
      (m) => m.session_id === sessionId && m.receiver_id === null
    );
    setSessionMessages(localHistory);

    if (!supabase || isDemoMode) return;

    supabase
      .from('messages')
      .select('*')
      .eq('session_id', sessionId)
      .is('receiver_id', null)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) setSessionMessages(data);
      });
  }, [isDemoMode, messages, sessionId]);

  // Realtime Postgres Changes (INSERT filtered by session_id) + Realtime Presence
  useEffect(() => {
    if (!currentUser) return;

    if (!supabase || isDemoMode) {
      const demoOnline = new Set<string>([currentUser.id]);
      if (session) demoOnline.add(session.teacher_id);
      participants
        .filter((p) => p.status === 'joined')
        .slice(0, 2)
        .forEach((p) => demoOnline.add(p.learner_id));
      setOnlineIds(demoOnline);
      return;
    }

    const channel = supabase.channel(`session-live:${sessionId}`, {
      config: {
        presence: { key: currentUser.id },
      },
    });

    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const msg = payload.new as ChatMessage;
          if (msg.receiver_id !== null) return;
          setSessionMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
          );
          if (msg.sender_id !== currentUser.id) {
            onNewUnreadMessage?.();
          }
        }
      )
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresenceMember>();
        const active = new Set<string>();
        Object.values(state).forEach((entries) => {
          entries.forEach((entry) => {
            if (entry.user_id) active.add(entry.user_id);
          });
        });
        setOnlineIds(active);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: currentUser.id,
            name: currentUser.name,
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [currentUser, isDemoMode, onNewUnreadMessage, participants, session, sessionId]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [sessionMessages.length]);

  const memberChips = useMemo(() => {
    if (!session) return [];
    const ids = new Set<string>([session.teacher_id]);
    participants
      .filter((p) => p.status === 'joined')
      .forEach((p) => ids.add(p.learner_id));

    return Array.from(ids).map((uid) => {
      const profile = getPeerProfile(uid);
      return {
        id: uid,
        name: profile?.name || 'Member',
        isTeacher: uid === session.teacher_id,
        online: onlineIds.has(uid),
      };
    });
  }, [getPeerProfile, onlineIds, participants, session]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!draft.trim() || isLockedOut) return;
    setSending(true);
    const ok = await sendSessionChatMessage(sessionId, draft);
    setSending(false);
    if (ok) setDraft('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full min-h-[360px]">
      {/* Presence Header */}
      <div className="pb-3 border-b border-white/12 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-amber-200" />
            <h3 className="text-sm font-semibold text-white">
              Live Class Chat
            </h3>
          </div>
          <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
            {onlineIds.size} online
          </span>
        </div>

        {/* Active member pills with green online indicators */}
        <div className="flex flex-wrap gap-1.5">
          {memberChips.map((member) => (
            <span
              key={member.id}
              className="liquid-glass-inner px-2.5 py-1 rounded-full text-[11px] text-stone-200 inline-flex items-center gap-1.5"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  member.online ? 'bg-emerald-400' : 'bg-slate-600'
                }`}
                aria-label={member.online ? 'Online' : 'Offline'}
              />
              <span className="max-w-[95px] truncate">{member.name}</span>
              {member.isTeacher && (
                <span className="text-[9px] font-mono uppercase text-amber-200">
                  Tutor
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Group Chat Feed (bg-slate-900/80 for smooth scrolling) */}
      <div
        ref={feedRef}
        className="flex-1 py-3 space-y-2.5 overflow-y-auto max-h-[38dvh] lg:max-h-[420px] pr-1"
      >
        {sessionMessages.length === 0 ? (
          <div className="py-8 text-left space-y-1">
            <p className="text-xs font-medium text-stone-300">
              No messages in this room yet
            </p>
            <p className="text-[11px] text-stone-400">
              Share notes, questions, or links with everyone in this live class.
            </p>
          </div>
        ) : (
          sessionMessages.map((msg) => {
            const isMine = msg.sender_id === currentUser?.id;
            const sender = getPeerProfile(msg.sender_id);
            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${
                  isMine ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isMine && (
                  <Avatar
                    name={sender?.name || 'Member'}
                    avatarUrl={sender?.avatar_url}
                    size="sm"
                  />
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                    isMine
                      ? 'bg-stone-100 text-slate-950 font-medium'
                      : 'bg-slate-900/80 border border-white/10 text-stone-100'
                  }`}
                >
                  {!isMine && (
                    <p className="text-[10px] font-semibold text-amber-200/90 mb-0.5">
                      {sender?.name || 'Member'}
                    </p>
                  )}
                  <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  <p
                    className={`text-[9px] mt-1 tabular-nums ${
                      isMine ? 'text-slate-600' : 'text-stone-400'
                    }`}
                  >
                    {new Date(msg.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Composer */}
      {isLockedOut ? (
        <div className="mt-2 rounded-2xl bg-rose-500/15 border border-rose-400/30 p-3 text-xs text-rose-100 flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          You have been removed from this live session chat.
        </div>
      ) : (
        <form
          onSubmit={handleSend}
          className="pt-2 border-t border-white/12 flex items-end gap-2"
        >
          <textarea
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message class room (Enter to send)..."
            className="liquid-glass-inner flex-1 min-h-[44px] max-h-24 px-3.5 py-2.5 rounded-[16px] text-xs text-white placeholder:text-slate-400/70 resize-none"
          />
          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={sending || !draft.trim()}
            type="submit"
            aria-label="Send class message"
            className="min-h-[44px] min-w-[44px] px-3.5 rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-950 font-semibold flex items-center justify-center transition cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </motion.button>
        </form>
      )}
    </div>
  );
};
