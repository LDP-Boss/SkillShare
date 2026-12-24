import React from 'react';
import { motion } from 'motion/react';
import {
  CalendarClock,
  Compass,
  Eye,
  MessageSquare,
  Radio,
  User,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NavTab } from '../types/database';
import { RollingCounter } from './ui/RollingCounter';
import { Avatar } from './ui/Avatar';
import { GlassButton, GlassView } from './glass';
import { TopUtilityControls } from './TopUtilityControls';
import { Footer } from './Footer';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'schedule', label: 'Schedule', icon: CalendarClock },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'profile', label: 'Profile', icon: User },
];

export const NavigationShell: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const {
    currentUser,
    activeTab,
    setActiveTab,
    sessions,
    messages,
    isDemoMode,
    exitDemoMode,
    activeClassroomSessionId,
    setActiveClassroomSessionId,
  } = useApp();

  const unreadCount = messages.filter(
    (m) => m.receiver_id === currentUser?.id && !m.read_at
  ).length;

  const liveSession = sessions.find(
    (s) =>
      s.id === activeClassroomSessionId ||
      (s.status === 'confirmed' && Boolean(s.started_at))
  );

  return (
    <div className="min-h-[100dvh] flex flex-col lg:flex-row">
      {/* Desktop Left-Hand Liquid Glass Sidebar Rail (> 1024px) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:p-4 z-30">
        <div className="liquid-glass liquid-glass-sheen h-full rounded-[24px] p-4 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="px-2 pt-1 flex items-center gap-3">
              <img
                src="/icon-192.png"
                alt="Skill Share logo"
                className="h-9 w-9 rounded-xl object-cover border border-white/20 shadow-md shrink-0"
              />
              <div>
                <p className="font-display text-2xl text-white leading-none tracking-editorial">
                  Skill Share
                </p>
                <p className="text-[11px] font-mono text-slate-300/75 mt-1 uppercase tracking-wider">
                  {isDemoMode ? 'Preview Mode' : 'Time Sharing'}
                </p>
              </div>
            </div>

            <nav className="space-y-1.5" aria-label="Primary Navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <motion.button
                    key={item.id}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-pressed={active}
                    aria-label={`${item.label}${item.id === 'messages' && unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                    className={`relative w-full min-h-[44px} px-4 rounded-full flex items-center gap-3 text-sm font-medium transition cursor-pointer ${
                      active
                        ? 'text-white'
                        : 'text-slate-300/80 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="activeNavIndicatorDesktop"
                        transition={{
                          type: 'spring',
                          stiffness: 400,
                          damping: 30,
                        }}
                        className="liquid-glass-pill-active absolute inset-0"
                      />
                    )}
                    <Icon className="h-4 w-4 relative z-10" />
                    <span className="relative z-10">{item.label}</span>
                    {item.id === 'messages' && unreadCount > 0 && (
                      <span className="relative z-10 ml-auto px-2 py-0.5 text-[11px] font-semibold tabular-nums rounded-full bg-cyan-400/20 text-cyan-100 border border-cyan-300/30">
                        {unreadCount}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </nav>
          </div>

          {/* Desktop Wallet Summary */}
          <div className="liquid-glass-inner rounded-[18px] p-3.5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-300/80">
              <span>Balance</span>
              <Wallet className="h-3.5 w-3.5 text-cyan-300/90" />
            </div>
            <div className="text-2xl font-semibold text-white flex items-baseline gap-1.5 tabular-nums tracking-editorial">
              <RollingCounter value={currentUser?.credits ?? 0} />
              <span className="text-xs font-normal text-slate-300/80">credits</span>
            </div>
            <p className="text-[11px] text-slate-300/70 tabular-nums">
              {Math.round((currentUser?.credits ?? 0) * 30)} mins available
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-[100dvh]">
        {/* Top Floating Bar: Demo/Exit Demo, Light/Dark, Appearance, Live Classroom & Wallet */}
        <header className="sticky top-0 z-20 px-4 pt-safe pb-2 pointer-events-none">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
            {/* Brand pill on mobile/tablet */}
            <GlassView
              variant="pill"
              className="pointer-events-auto lg:hidden px-3.5 py-1.5 flex items-center gap-2 min-h-[44px]"
            >
              <img
                src="/favicon.png"
                alt="Skill Share logo"
                className="h-6 w-6 rounded-lg object-cover border border-white/20 shrink-0"
              />
              <span className="font-display text-lg text-white leading-none">
                Skill Share
              </span>
              {isDemoMode && (
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/[0.08] border border-white/15 text-slate-200">
                  Demo
                </span>
              )}
            </GlassView>

            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <TopUtilityControls showDemoAction={true} />

              {/* Active Live Classroom Floating Bar */}
              {liveSession && (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => setActiveClassroomSessionId(liveSession.id)}
                  className="liquid-glass-pill pointer-events-auto min-h-[44px] px-4 flex items-center gap-2 border-emerald-400/40 cursor-pointer"
                >
                  <Radio className="h-4 w-4 text-emerald-300 animate-pulse" />
                  <span className="text-xs font-medium text-emerald-100 max-w-[140px] truncate">
                    Live: {liveSession.skill_name}
                  </span>
                </motion.button>
              )}

              {/* Top Profile & Credit-Wallet Pill */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setActiveTab('profile')}
                className="liquid-glass-pill pointer-events-auto min-h-[44px] pl-1.5 pr-4 flex items-center gap-2.5 cursor-pointer"
                title="Open Profile & Credit Wallet"
              >
                {currentUser ? (
                  <Avatar
                    name={currentUser.name}
                    avatarUrl={currentUser.avatar_url}
                    size="sm"
                  />
                ) : (
                  <Wallet className="h-4 w-4 text-cyan-300 ml-2" />
                )}
                <RollingCounter
                  value={currentUser?.credits ?? 0}
                  className="text-sm font-semibold text-white"
                />
                <span className="text-xs text-slate-300 font-medium">cr</span>
              </motion.button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 pt-2 pb-24 lg:pb-6">
          <div className="max-w-5xl mx-auto space-y-4">
            {isDemoMode && (
              <GlassView
                variant="surface"
                className="rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 text-xs text-slate-200">
                  <Eye className="h-4 w-4 text-amber-200 shrink-0" />
                  <span>
                    <strong>Demo Mode:</strong> Previewing Skill Share with
                    sample data. Sign in to save your classes & credits.
                  </span>
                </div>
                <GlassButton
                  variant="primary"
                  onClick={exitDemoMode}
                  className="px-4 text-xs shrink-0"
                >
                  Sign In to Save
                </GlassButton>
              </GlassView>
            )}
            {children}
            <Footer />
          </div>
        </main>
      </div>

      {/* Floating Bottom Liquid Glass Dock (Mobile & Tablet < 1024px) */}
      <nav
        aria-label="Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 px-3 pb-safe pointer-events-none"
      >
        <div className="liquid-glass liquid-glass-sheen pointer-events-auto max-w-md mx-auto rounded-2xl backdrop-blur-xl bg-black/30 border border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.65)] p-1.5 grid grid-cols-4 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-pressed={active}
                aria-label={`${item.label}${item.id === 'messages' && unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                className={`relative min-h-[48px]} rounded-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition cursor-pointer ${
                  active ? 'text-white' : 'text-slate-300/75 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavIndicatorMobile"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className="liquid-glass-pill-active absolute inset-0"
                  />
                )}
                <div className="relative z-10">
                  <Icon className="h-4 w-4" />
                  {item.id === 'messages' && unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 px-1 min-w-[16px] h-4 rounded-full bg-cyan-300 text-slate-950 text-[10px] font-bold tabular-nums flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <span className="relative z-10">{item.label}</span>
              </motion.button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
