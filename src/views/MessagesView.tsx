import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Ban,
  MessageSquare,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/ui/Avatar';

export const MessagesView: React.FC = () => {
  const {
    currentUser,
    mentors,
    sessions,
    messages,
    activeChatPeerId,
    openChatWithPeer,
    sendMessage,
    markThreadRead,
    getPeerProfile,
    isBlockedPair,
  } = useApp();

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(activeChatPeerId));

  const peerList = useMemo(() => {
    const ids = new Set<string>();
    messages.forEach((m) => {
      if (!m.receiver_id) return;
      if (m.sender_id !== currentUser?.id) ids.add(m.sender_id);
      if (m.receiver_id !== currentUser?.id) ids.add(m.receiver_id);
    });
    sessions.forEach((s) => {
      if (s.teacher_id !== currentUser?.id) ids.add(s.teacher_id);
      if (s.learner_id !== currentUser?.id) ids.add(s.learner_id);
    });
    mentors.slice(0, 4).forEach((m) => {
      if (m.id !== currentUser?.id) ids.add(m.id);
    });

    return Array.from(ids)
      .map((id) => {
        const profile = getPeerProfile(id);
        const threadMsgs = messages.filter(
          (m) =>
            (m.sender_id === id && m.receiver_id === currentUser?.id) ||
            (m.sender_id === currentUser?.id && m.receiver_id === id)
        );
        const lastMsg = threadMsgs[threadMsgs.length - 1];
        const unread = threadMsgs.filter(
          (m) => m.sender_id === id && !m.read_at
        ).length;
        return { id, profile, lastMsg, unread };
      })
      .filter((item) => Boolean(item.profile));
  }, [currentUser?.id, getPeerProfile, mentors, messages, sessions]);

  const selectedPeerId = activeChatPeerId || peerList[0]?.id || null;
  const selectedPeer = selectedPeerId ? getPeerProfile(selectedPeerId) : undefined;
  const blocked = selectedPeerId ? isBlockedPair(selectedPeerId) : false;

  const activeThreadMessages = useMemo(() => {
    if (!selectedPeerId || !currentUser) return [];
    return messages.filter(
      (m) =>
        (m.sender_id === selectedPeerId && m.receiver_id === currentUser.id) ||
        (m.sender_id === currentUser.id && m.receiver_id === selectedPeerId)
    );
  }, [currentUser, messages, selectedPeerId]);

  useEffect(() => {
    if (selectedPeerId) {
      markThreadRead(selectedPeerId);
    }
  }, [selectedPeerId, activeThreadMessages.length, markThreadRead]);

  const handleSelectPeer = (peerId: string) => {
    openChatWithPeer(peerId);
    setMobileShowChat(true);
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedPeerId || !draft.trim() || blocked) return;
    setSending(true);
    const ok = await sendMessage(selectedPeerId, draft);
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
    <div className="space-y-4">
      <section className="pt-2 space-y-1 text-left">
        <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan-300/85">
          1-on-1 Realtime
        </p>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-display text-4xl sm:text-5xl text-white tracking-editorial leading-[1.02]">
            Messages
          </h1>
          <span className="text-[11px] font-mono text-slate-300/80 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
            Block-protected chat · 90-day auto-cleanup
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[62dvh]">
        {/* Thread List */}
        <div
          className={`liquid-glass md:col-span-5 lg:col-span-4 rounded-[24px] p-3 space-y-1.5 ${
            mobileShowChat ? 'hidden md:block' : 'block'
          }`}
        >
          <p className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Conversations ({peerList.length})
          </p>

          {peerList.length === 0 ? (
            <div className="p-4 text-xs text-slate-300/80">
              No conversations yet. Message any mentor from Discover.
            </div>
          ) : (
            peerList.map(({ id, profile, lastMsg, unread }) => {
              const active = selectedPeerId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectPeer(id)}
                  className={`w-full min-h-[56px] p-3 rounded-[16px] flex items-center gap-3 text-left transition cursor-pointer ${
                    active
                      ? 'liquid-glass-inner bg-white/[0.10] border-white/25'
                      : 'hover:bg-white/[0.05] border border-transparent'
                  }`}
                >
                  <Avatar
                    name={profile?.name || 'Peer'}
                    avatarUrl={profile?.avatar_url}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-white truncate">
                        {profile?.name}
                      </p>
                      {unread > 0 && (
                        <span className="px-1.5 min-w-[18px] h-[18px] rounded-full bg-cyan-300 text-slate-950 text-[10px] font-bold tabular-nums flex items-center justify-center">
                          {unread}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300/75 truncate mt-0.5">
                      {lastMsg?.content || 'Start a 1-on-1 thread'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Active Chat Thread */}
        <div
          className={`liquid-glass md:col-span-7 lg:col-span-8 rounded-[24px] flex flex-col overflow-hidden ${
            mobileShowChat ? 'flex' : 'hidden md:flex'
          }`}
        >
          {selectedPeer ? (
            <>
              <div className="p-3.5 border-b border-white/12 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileShowChat(false)}
                  aria-label="Back to threads"
                  className="md:hidden min-h-[44px] min-w-[44px] -ml-1 rounded-2xl flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <Avatar
                  name={selectedPeer.name}
                  avatarUrl={selectedPeer.avatar_url}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {selectedPeer.name}
                  </p>
                  <p className="text-[11px] text-slate-300/80 tabular-nums">
                    ★ {selectedPeer.avg_rating.toFixed(1)} by{' '}
                    {selectedPeer.review_count} users
                  </p>
                </div>
              </div>

              <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[50dvh]">
                {activeThreadMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-start justify-center text-left py-8 space-y-1">
                    <MessageSquare className="h-5 w-5 text-slate-400" />
                    <p className="text-sm font-medium text-slate-200">
                      No messages yet
                    </p>
                    <p className="text-xs text-slate-400">
                      Coordinate session goals or share a meeting link.
                    </p>
                  </div>
                ) : (
                  activeThreadMessages.map((msg) => {
                    const isMine = msg.sender_id === currentUser?.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-[18px] px-3.5 py-2.5 text-sm leading-relaxed ${
                            isMine
                              ? 'bg-white text-slate-950 font-medium shadow-md shadow-white/10'
                              : 'bg-slate-900/80 border border-white/10 text-slate-100'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">
                            {msg.content}
                          </p>
                          <p
                            className={`text-[10px] mt-1 tabular-nums ${
                              isMine ? 'text-slate-600' : 'text-slate-300/70'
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

              {blocked ? (
                <div className="p-4 border-t border-rose-400/30 bg-rose-500/15 text-xs text-rose-100 flex items-center gap-2">
                  <Ban className="h-4 w-4 shrink-0" />
                  Messaging is blocked between these accounts.
                </div>
              ) : (
                <form
                  onSubmit={handleSend}
                  className="p-3 border-t border-white/12 flex items-end gap-2"
                >
                  <textarea
                    rows={1}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Write a message (Enter to send)..."
                    className="liquid-glass-inner flex-1 min-h-[44px] max-h-28 px-3.5 py-2.5 rounded-[16px] text-sm text-white placeholder:text-slate-400/70 resize-none"
                  />
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    disabled={sending || !draft.trim()}
                    type="submit"
                    aria-label="Send message"
                    className="min-h-[44px] min-w-[44px] px-4 rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-950 font-semibold flex items-center justify-center transition cursor-pointer shadow-lg shadow-white/10"
                  >
                    <Send className="h-4 w-4" />
                  </motion.button>
                </form>
              )}
            </>
          ) : (
            <div className="p-8 text-sm text-slate-300/80">
              Select a conversation to begin messaging.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
