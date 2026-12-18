import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DEMO_BLOCKS,
  DEMO_CURRENT_USER,
  DEMO_LEARNING_LOGS,
  DEMO_MENTORS,
  DEMO_MESSAGES,
  DEMO_MY_SKILLS,
  DEMO_REVIEWS,
  DEMO_SESSIONS,
} from '../lib/demoData';
import { notifyError } from '../lib/errors';
import { subscribeToWebPush, triggerPushAlert } from '../lib/push';
import {
  buildRecommendedNextSteps,
  type NextStepRecommendation,
} from '../lib/recommendations';
import {
  clearEarlyPasswordRecoveryFlag,
  hasPendingPasswordRecovery,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import type {
  ChatMessage,
  ExperienceLevel,
  LearningLog,
  MentorWithSkills,
  NavTab,
  ReviewRecord,
  SessionRecord,
  UserBlock,
  UserProfile,
  UserSkill,
} from '../types/database';

interface AppContextValue {
  loading: boolean;
  isDemoMode: boolean;
  isAuthenticated: boolean;
  isPasswordRecovery: boolean;
  needsOnboarding: boolean;
  currentUser: UserProfile | null;
  mySkills: UserSkill[];
  mentors: MentorWithSkills[];
  sessions: SessionRecord[];
  blocks: UserBlock[];
  learningLogs: LearningLog[];
  reviews: ReviewRecord[];
  messages: ChatMessage[];
  recommendations: NextStepRecommendation[];
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  activeChatPeerId: string | null;
  openChatWithPeer: (peerId: string) => void;
  activeClassroomSessionId: string | null;
  setActiveClassroomSessionId: (id: string | null) => void;
  pendingFeedbackSession: SessionRecord | null;
  dismissFeedbackPrompt: () => void;
  pushEnabled: boolean;
  // Auth & Onboarding
  signInWithGoogle: () => Promise<void>;
  signInWithMagicLink: (email: string) => Promise<boolean>;
  signInWithPassword: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signUpWithPassword: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  resetPasswordForEmail: (
    email: string
  ) => Promise<{ ok: boolean; error?: string }>;
  updateUserPassword: (
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  clearPasswordRecovery: () => void;
  enterDemoMode: () => void;
  signOut: () => Promise<void>;
  completeOnboarding: (payload: {
    name: string;
    bio: string;
    skillName: string;
    category: string;
    experienceLevel: ExperienceLevel;
  }) => Promise<boolean>;
  // Profile & Skills
  updateProfileBio: (name: string, bio: string) => Promise<boolean>;
  addTeachableSkill: (payload: {
    skillName: string;
    category: string;
    experienceLevel: ExperienceLevel;
  }) => Promise<boolean>;
  removeTeachableSkill: (skillId: string) => Promise<void>;
  enablePushNotifications: () => Promise<boolean>;
  // Session Lifecycle & Credit Escrow
  bookSession: (payload: {
    teacherId: string;
    skillName: string;
    scheduledAt: string;
    estimatedMins: number;
    meetingUrl: string;
  }) => Promise<boolean>;
  confirmSession: (sessionId: string, meetingUrl?: string) => Promise<boolean>;
  startLiveClass: (sessionId: string) => Promise<void>;
  completeSession: (sessionId: string, actualMins: number) => Promise<boolean>;
  cancelSessionByLearner: (sessionId: string) => Promise<boolean>;
  removeLearnerFromClass: (
    sessionId: string,
    reason: string,
    actualMins: number
  ) => Promise<boolean>;
  blockLearner: (payload: {
    learnerId: string;
    sessionId: string | null;
    reasonCategory: string;
    reasonDetails: string;
  }) => Promise<boolean>;
  // Feedback & Messaging
  submitReview: (payload: {
    sessionId: string;
    revieweeId: string;
    rating: number;
    tags: string[];
    comment: string;
  }) => Promise<boolean>;
  sendMessage: (
    receiverId: string,
    content: string,
    sessionId?: string | null
  ) => Promise<boolean>;
  markThreadRead: (peerId: string) => Promise<void>;
  getPeerProfile: (userId: string) => UserProfile | undefined;
  isBlockedPair: (userId: string) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(!isSupabaseConfigured);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(() =>
    hasPendingPasswordRecovery()
  );
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [mySkills, setMySkills] = useState<UserSkill[]>([]);
  const [mentors, setMentors] = useState<MentorWithSkills[]>([]);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [blocks, setBlocks] = useState<UserBlock[]>([]);
  const [learningLogs, setLearningLogs] = useState<LearningLog[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [activeTab, setActiveTab] = useState<NavTab>('discover');
  const [activeChatPeerId, setActiveChatPeerId] = useState<string | null>(null);
  const [activeClassroomSessionId, setActiveClassroomSessionId] = useState<
    string | null
  >(null);
  const [pendingFeedbackSession, setPendingFeedbackSession] =
    useState<SessionRecord | null>(null);
  const [pushEnabled, setPushEnabled] = useState(
    typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  const loadSupabaseData = useCallback(async (userId: string) => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [
        profileRes,
        skillsRes,
        allUsersRes,
        allSkillsRes,
        sessionsRes,
        blocksRes,
        logsRes,
        reviewsRes,
        messagesRes,
      ] = await Promise.all([
        supabase.from('users').select('*').eq('id', userId).single(),
        supabase.from('user_skills').select('*').eq('user_id', userId),
        supabase.from('users').select('*'),
        supabase.from('user_skills').select('*'),
        supabase
          .from('sessions')
          .select('*')
          .or(`teacher_id.eq.${userId},learner_id.eq.${userId}`)
          .order('scheduled_at', { ascending: true }),
        supabase
          .from('user_blocks')
          .select('*')
          .or(`teacher_id.eq.${userId},blocked_learner_id.eq.${userId}`),
        supabase.from('learning_logs').select('*').eq('learner_id', userId),
        supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('messages')
          .select('*')
          .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
          .order('created_at', { ascending: true }),
      ]);

      if (profileRes.error) {
        notifyError('ERR_AUTH', profileRes.error, {
          table: 'users',
          user_id: userId,
        });
      } else {
        setCurrentUser({
          ...profileRes.data,
          credits: Number(profileRes.data.credits),
          avg_rating: Number(profileRes.data.avg_rating),
        });
      }

      if (!skillsRes.error && skillsRes.data) {
        setMySkills(skillsRes.data);
        if (skillsRes.data.length > 0) setOnboardingDismissed(true);
      }

      const usersMap = new Map<string, UserProfile>();
      (allUsersRes.data || []).forEach((u) => {
        usersMap.set(u.id, {
          ...u,
          credits: Number(u.credits),
          avg_rating: Number(u.avg_rating),
        });
      });

      const skillsByUser = new Map<string, UserSkill[]>();
      (allSkillsRes.data || []).forEach((sk) => {
        const list = skillsByUser.get(sk.user_id) || [];
        list.push(sk);
        skillsByUser.set(sk.user_id, list);
      });

      const mentorList: MentorWithSkills[] = Array.from(usersMap.values())
        .filter((u) => (skillsByUser.get(u.id) || []).length > 0)
        .map((u) => ({
          ...u,
          skills: skillsByUser.get(u.id) || [],
        }));
      setMentors(mentorList);

      if (!sessionsRes.error && sessionsRes.data) {
        setSessions(
          sessionsRes.data.map((s) => ({
            ...s,
            credits_held: Number(s.credits_held),
            credits_transferred: Number(s.credits_transferred),
          }))
        );
      }

      if (!blocksRes.error && blocksRes.data) setBlocks(blocksRes.data);
      if (!logsRes.error && logsRes.data) setLearningLogs(logsRes.data);
      if (!reviewsRes.error && reviewsRes.data) {
        setReviews(
          reviewsRes.data.map((r) => ({
            ...r,
            reviewer_name: usersMap.get(r.reviewer_id)?.name || 'Peer Member',
            reviewer_avatar: usersMap.get(r.reviewer_id)?.avatar_url || null,
          }))
        );
      }
      if (!messagesRes.error && messagesRes.data) setMessages(messagesRes.data);
    } catch (err) {
      notifyError('ERR_UNKNOWN', err, { user_id: userId });
    } finally {
      setLoading(false);
    }
  }, []);

  // Initialize Auth Session or Demo Mode
  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        notifyError('ERR_AUTH', error, { severity: 'toast' });
      }
      const sessionUser = data.session?.user;
      if (sessionUser) {
        setIsDemoMode(false);
        setIsAuthenticated(true);
        if (hasPendingPasswordRecovery()) {
          setIsPasswordRecovery(true);
        }
        loadSupabaseData(sessionUser.id);
      } else {
        setLoading(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      if (session?.user) {
        setIsDemoMode(false);
        setIsAuthenticated(true);
        loadSupabaseData(session.user.id);
      } else {
        setIsAuthenticated(false);
        setCurrentUser(null);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadSupabaseData]);

  // Realtime WebSocket Subscriptions for Messages & Sessions
  useEffect(() => {
    if (!supabase || isDemoMode || !currentUser) return;

    const channel = supabase
      .channel(`skillshare-realtime-${currentUser.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const msg = payload.new as ChatMessage;
          if (
            msg.sender_id === currentUser.id ||
            msg.receiver_id === currentUser.id
          ) {
            setMessages((prev) =>
              prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
            );
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sessions',
        },
        () => {
          loadSupabaseData(currentUser.id);
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          notifyError(
            'ERR_REALTIME_DROP',
            `Realtime channel status: ${status}`,
            { user_id: currentUser.id, table: 'messages', severity: 'toast' }
          );
        }
      });

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [currentUser, isDemoMode, loadSupabaseData]);

  // Enter interactive zero-config Demo Mode
  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
    setIsAuthenticated(true);
    setCurrentUser(DEMO_CURRENT_USER);
    setMySkills(DEMO_MY_SKILLS);
    setMentors(DEMO_MENTORS);
    setSessions(DEMO_SESSIONS);
    setBlocks(DEMO_BLOCKS);
    setLearningLogs(DEMO_LEARNING_LOGS);
    setReviews(DEMO_REVIEWS);
    setMessages(DEMO_MESSAGES);
    setOnboardingDismissed(true);
    setActiveChatPeerId(DEMO_MENTORS[0].id);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) {
      enterDemoMode();
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) {
      notifyError('ERR_AUTH', error, { severity: 'blocking' });
    }
  }, [enterDemoMode]);

  const signInWithMagicLink = useCallback(async (email: string) => {
    if (!supabase) return false;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      notifyError('ERR_AUTH', error, { severity: 'blocking' });
      return false;
    }
    return true;
  }, []);

  const signInWithPassword = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        return {
          ok: false,
          error:
            'Supabase credentials are not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or use Interactive Preview.',
        };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        notifyError('ERR_AUTH', error, { severity: 'toast' });
        return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    []
  );

  const signUpWithPassword = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        return {
          ok: false,
          error:
            'Supabase credentials are not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or use Interactive Preview.',
        };
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) {
        notifyError('ERR_AUTH', error, { severity: 'toast' });
        return { ok: false, error: error.message };
      }
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        return {
          ok: false,
          error: 'An account with this email already exists. Try signing in instead.',
        };
      }
      return {
        ok: true,
        needsEmailConfirmation: !data.session,
      };
    },
    []
  );

  const resetPasswordForEmail = useCallback(async (email: string) => {
    if (!supabase) {
      return {
        ok: false,
        error:
          'Supabase credentials are not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or use Interactive Preview.',
      };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) {
      notifyError('ERR_AUTH', error, { severity: 'toast' });
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }, []);

  const updateUserPassword = useCallback(async (newPassword: string) => {
    if (!supabase) {
      return {
        ok: false,
        error: 'Supabase is not configured in this preview environment.',
      };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      notifyError('ERR_AUTH', error, { severity: 'toast' });
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    clearEarlyPasswordRecoveryFlag();
    setIsPasswordRecovery(false);
    if (
      typeof window !== 'undefined' &&
      (window.location.hash.includes('access_token') ||
        window.location.hash.includes('type=recovery') ||
        window.location.search.includes('code='))
    ) {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  const signOut = useCallback(async () => {
    if (supabase && !isDemoMode) {
      await supabase.auth.signOut();
    }
    clearPasswordRecovery();
    setIsAuthenticated(false);
    setCurrentUser(null);
    setActiveClassroomSessionId(null);
    setOnboardingDismissed(false);
  }, [clearPasswordRecovery, isDemoMode]);

  const needsOnboarding = useMemo(() => {
    if (!isAuthenticated || !currentUser) return false;
    if (onboardingDismissed) return false;
    return mySkills.length === 0;
  }, [isAuthenticated, currentUser, mySkills.length, onboardingDismissed]);

  const completeOnboarding = useCallback(
    async (payload: {
      name: string;
      bio: string;
      skillName: string;
      category: string;
      experienceLevel: ExperienceLevel;
    }) => {
      if (!currentUser) return false;
      if (isDemoMode || !supabase) {
        const newSkill: UserSkill = {
          id: `sk-${Date.now()}`,
          user_id: currentUser.id,
          skill_name: payload.skillName.trim(),
          category: payload.category,
          experience_level: payload.experienceLevel,
        };
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                name: payload.name.trim(),
                bio: payload.bio.trim(),
                credits: 5.0,
              }
            : prev
        );
        setMySkills([newSkill]);
        setOnboardingDismissed(true);
        return true;
      }

      const { error: userErr } = await supabase
        .from('users')
        .update({ name: payload.name.trim(), bio: payload.bio.trim() })
        .eq('id', currentUser.id);
      if (userErr) {
        notifyError('ERR_AUTH', userErr, {
          table: 'users',
          user_id: currentUser.id,
        });
        return false;
      }

      const { error: skillErr } = await supabase.from('user_skills').insert({
        user_id: currentUser.id,
        skill_name: payload.skillName.trim(),
        category: payload.category,
        experience_level: payload.experienceLevel,
      });
      if (skillErr) {
        notifyError('ERR_VALIDATION', skillErr, {
          table: 'user_skills',
          user_id: currentUser.id,
        });
        return false;
      }

      setOnboardingDismissed(true);
      await loadSupabaseData(currentUser.id);
      return true;
    },
    [currentUser, isDemoMode, loadSupabaseData]
  );

  const updateProfileBio = useCallback(
    async (name: string, bio: string) => {
      if (!currentUser) return false;
      if (isDemoMode || !supabase) {
        setCurrentUser((prev) =>
          prev ? { ...prev, name: name.trim(), bio: bio.trim() } : prev
        );
        return true;
      }
      const { error } = await supabase
        .from('users')
        .update({ name: name.trim(), bio: bio.trim() })
        .eq('id', currentUser.id);
      if (error) {
        notifyError('ERR_UNKNOWN', error, {
          table: 'users',
          user_id: currentUser.id,
        });
        return false;
      }
      setCurrentUser((prev) =>
        prev ? { ...prev, name: name.trim(), bio: bio.trim() } : prev
      );
      return true;
    },
    [currentUser, isDemoMode]
  );

  const addTeachableSkill = useCallback(
    async (payload: {
      skillName: string;
      category: string;
      experienceLevel: ExperienceLevel;
    }) => {
      if (!currentUser) return false;
      if (isDemoMode || !supabase) {
        const created: UserSkill = {
          id: `sk-${Date.now()}`,
          user_id: currentUser.id,
          skill_name: payload.skillName.trim(),
          category: payload.category,
          experience_level: payload.experienceLevel,
        };
        setMySkills((prev) => [...prev, created]);
        return true;
      }
      const { data, error } = await supabase
        .from('user_skills')
        .insert({
          user_id: currentUser.id,
          skill_name: payload.skillName.trim(),
          category: payload.category,
          experience_level: payload.experienceLevel,
        })
        .select()
        .single();
      if (error) {
        notifyError('ERR_VALIDATION', error, {
          table: 'user_skills',
          user_id: currentUser.id,
        });
        return false;
      }
      setMySkills((prev) => [...prev, data]);
      return true;
    },
    [currentUser, isDemoMode]
  );

  const removeTeachableSkill = useCallback(
    async (skillId: string) => {
      if (!currentUser) return;
      if (isDemoMode || !supabase) {
        setMySkills((prev) => prev.filter((s) => s.id !== skillId));
        return;
      }
      const { error } = await supabase
        .from('user_skills')
        .delete()
        .eq('id', skillId)
        .eq('user_id', currentUser.id);
      if (error) {
        notifyError('ERR_UNKNOWN', error, {
          table: 'user_skills',
          user_id: currentUser.id,
        });
        return;
      }
      setMySkills((prev) => prev.filter((s) => s.id !== skillId));
    },
    [currentUser, isDemoMode]
  );

  const enablePushNotifications = useCallback(async () => {
    if (!currentUser) return false;
    const ok = await subscribeToWebPush(currentUser.id);
    setPushEnabled(ok);
    return ok;
  }, [currentUser]);

  const isBlockedPair = useCallback(
    (userId: string) =>
      blocks.some(
        (b) =>
          (b.teacher_id === userId &&
            b.blocked_learner_id === currentUser?.id) ||
          (b.teacher_id === currentUser?.id && b.blocked_learner_id === userId)
      ),
    [blocks, currentUser?.id]
  );

  const bookSession = useCallback(
    async (payload: {
      teacherId: string;
      skillName: string;
      scheduledAt: string;
      estimatedMins: number;
      meetingUrl: string;
    }) => {
      if (!currentUser) return false;

      if (isBlockedPair(payload.teacherId)) {
        notifyError(
          'ERR_TEACHER_BLOCKED',
          'You are blocked from booking classes with this teacher.',
          { user_id: currentUser.id, rpc: 'book_session' }
        );
        return false;
      }

      const escrowCredits = Number((payload.estimatedMins / 30).toFixed(2));

      if (isDemoMode || !supabase) {
        if (currentUser.credits < escrowCredits) {
          notifyError(
            'ERR_CREDIT_ESCROW',
            `Insufficient credits: need ${escrowCredits.toFixed(2)}, have ${currentUser.credits.toFixed(2)}.`,
            { user_id: currentUser.id, rpc: 'book_session' }
          );
          return false;
        }
        const created: SessionRecord = {
          id: `sess-${Date.now()}`,
          teacher_id: payload.teacherId,
          learner_id: currentUser.id,
          skill_name: payload.skillName,
          scheduled_at: payload.scheduledAt,
          estimated_mins: payload.estimatedMins,
          actual_mins: null,
          credits_held: escrowCredits,
          credits_transferred: 0,
          meeting_url:
            payload.meetingUrl.trim() ||
            `https://meet.jit.si/SkillShare-${Date.now()}`,
          status: 'pending',
          termination_reason: null,
          started_at: null,
        };
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                credits: Number((prev.credits - escrowCredits).toFixed(2)),
              }
            : prev
        );
        setSessions((prev) => [created, ...prev]);
        return true;
      }

      const { data, error } = await supabase.rpc('book_session', {
        p_teacher_id: payload.teacherId,
        p_skill_name: payload.skillName,
        p_scheduled_at: payload.scheduledAt,
        p_estimated_mins: payload.estimatedMins,
        p_meeting_url: payload.meetingUrl,
      });

      if (error) {
        notifyError('ERR_CREDIT_ESCROW', error, {
          rpc: 'book_session',
          user_id: currentUser.id,
        });
        return false;
      }

      await triggerPushAlert({
        userId: payload.teacherId,
        title: `New Class Request: ${payload.skillName}`,
        body: `${currentUser.name} requested a ${payload.estimatedMins}-min session (${escrowCredits.toFixed(2)} cr escrowed).`,
        url: '/?tab=schedule',
        type: 'booking',
      });

      if (data) {
        await loadSupabaseData(currentUser.id);
      }
      return true;
    },
    [currentUser, isBlockedPair, isDemoMode, loadSupabaseData]
  );

  const confirmSession = useCallback(
    async (sessionId: string, meetingUrl?: string) => {
      if (!currentUser) return false;
      const target = sessions.find((s) => s.id === sessionId);

      if (isDemoMode || !supabase) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  status: 'confirmed',
                  meeting_url: meetingUrl?.trim() || s.meeting_url,
                }
              : s
          )
        );
        return true;
      }

      const { error } = await supabase.rpc('confirm_session', {
        p_session_id: sessionId,
        p_meeting_url: meetingUrl || null,
      });

      if (error) {
        notifyError('ERR_SESSION_STATE', error, {
          rpc: 'confirm_session',
          session_id: sessionId,
          user_id: currentUser.id,
        });
        return false;
      }

      if (target) {
        await triggerPushAlert({
          userId: target.learner_id,
          title: `Class Confirmed: ${target.skill_name}`,
          body: `${currentUser.name} confirmed your upcoming session.`,
          url: '/?tab=schedule',
          type: 'booking',
        });
      }

      await loadSupabaseData(currentUser.id);
      return true;
    },
    [currentUser, isDemoMode, loadSupabaseData, sessions]
  );

  const startLiveClass = useCallback(
    async (sessionId: string) => {
      setActiveClassroomSessionId(sessionId);
      const nowIso = new Date().toISOString();
      if (isDemoMode || !supabase) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId && !s.started_at
              ? { ...s, started_at: nowIso }
              : s
          )
        );
        return;
      }
      const { error } = await supabase.rpc('start_session', {
        p_session_id: sessionId,
      });
      if (error) {
        notifyError('ERR_SESSION_STATE', error, {
          rpc: 'start_session',
          session_id: sessionId,
          user_id: currentUser?.id,
          severity: 'toast',
        });
      } else if (currentUser) {
        await loadSupabaseData(currentUser.id);
      }
    },
    [currentUser, isDemoMode, loadSupabaseData]
  );

  const completeSession = useCallback(
    async (sessionId: string, actualMins: number) => {
      if (!currentUser) return false;
      const target = sessions.find((s) => s.id === sessionId);
      if (!target) return false;

      if (isDemoMode || !supabase) {
        const clampedMins = Math.max(1, Math.round(actualMins));
        const transferred = Math.min(
          target.credits_held,
          Number((clampedMins / 30).toFixed(2))
        );
        const refund = Math.max(
          0,
          Number((target.credits_held - transferred).toFixed(2))
        );

        const updatedSession: SessionRecord = {
          ...target,
          status: 'completed',
          actual_mins: clampedMins,
          credits_transferred: transferred,
        };

        setSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? updatedSession : s))
        );

        // Adjust current user's wallet based on role
        setCurrentUser((prev) => {
          if (!prev) return prev;
          if (target.teacher_id === prev.id) {
            return {
              ...prev,
              credits: Number((prev.credits + transferred).toFixed(2)),
            };
          }
          if (target.learner_id === prev.id) {
            return {
              ...prev,
              credits: Number((prev.credits + refund).toFixed(2)),
            };
          }
          return prev;
        });

        // Update learning_logs if current user was learner
        if (target.learner_id === currentUser.id) {
          const mentorSkill = mentors
            .find((m) => m.id === target.teacher_id)
            ?.skills.find((sk) => sk.skill_name === target.skill_name);
          const category = mentorSkill?.category || 'Code & Engineering';
          setLearningLogs((prev) => {
            const idx = prev.findIndex(
              (l) =>
                l.skill_name === target.skill_name && l.category === category
            );
            if (idx >= 0) {
              return prev.map((l, i) =>
                i === idx ? { ...l, completed_count: l.completed_count + 1 } : l
              );
            }
            return [
              ...prev,
              {
                id: `log-${Date.now()}`,
                learner_id: currentUser.id,
                category,
                skill_name: target.skill_name,
                completed_count: 1,
              },
            ];
          });
        }

        setActiveClassroomSessionId(null);
        setPendingFeedbackSession(updatedSession);
        return true;
      }

      const { data, error } = await supabase.rpc('complete_session', {
        p_session_id: sessionId,
        p_actual_mins: Math.max(1, Math.round(actualMins)),
      });

      if (error) {
        notifyError('ERR_SESSION_STATE', error, {
          rpc: 'complete_session',
          session_id: sessionId,
          user_id: currentUser.id,
        });
        return false;
      }

      setActiveClassroomSessionId(null);
      if (data) {
        setPendingFeedbackSession({
          ...data,
          credits_held: Number(data.credits_held),
          credits_transferred: Number(data.credits_transferred),
        });
      }
      await loadSupabaseData(currentUser.id);
      return true;
    },
    [currentUser, isDemoMode, loadSupabaseData, mentors, sessions]
  );

  const cancelSessionByLearner = useCallback(
    async (sessionId: string) => {
      if (!currentUser) return false;
      const target = sessions.find((s) => s.id === sessionId);
      if (!target) return false;

      if (isDemoMode || !supabase) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  status: 'cancelled',
                  termination_reason: 'Cancelled by learner',
                }
              : s
          )
        );
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                credits: Number((prev.credits + target.credits_held).toFixed(2)),
              }
            : prev
        );
        return true;
      }

      const { error } = await supabase.rpc('cancel_session_by_learner', {
        p_session_id: sessionId,
      });

      if (error) {
        notifyError('ERR_SESSION_STATE', error, {
          rpc: 'cancel_session_by_learner',
          session_id: sessionId,
          user_id: currentUser.id,
        });
        return false;
      }

      await triggerPushAlert({
        userId: target.teacher_id,
        title: `Session Cancelled: ${target.skill_name}`,
        body: `${currentUser.name} cancelled the upcoming class.`,
        url: '/?tab=schedule',
        type: 'booking',
      });

      await loadSupabaseData(currentUser.id);
      return true;
    },
    [currentUser, isDemoMode, loadSupabaseData, sessions]
  );

  const removeLearnerFromClass = useCallback(
    async (sessionId: string, reason: string, actualMins: number) => {
      if (!currentUser) return false;
      const target = sessions.find((s) => s.id === sessionId);
      if (!target) return false;

      if (isDemoMode || !supabase) {
        const effectiveMins =
          target.status === 'pending' ? 0 : Math.max(0, Math.round(actualMins));
        const transferred =
          effectiveMins > 0
            ? Math.min(
                target.credits_held,
                Number((effectiveMins / 30).toFixed(2))
              )
            : 0;
        const updatedSession: SessionRecord = {
          ...target,
          status: 'removed_by_teacher',
          actual_mins: effectiveMins,
          credits_transferred: transferred,
          termination_reason: reason.trim(),
        };
        setSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? updatedSession : s))
        );
        if (transferred > 0) {
          setCurrentUser((prev) =>
            prev
              ? {
                  ...prev,
                  credits: Number((prev.credits + transferred).toFixed(2)),
                }
              : prev
          );
        }
        setActiveClassroomSessionId(null);
        if (effectiveMins > 0) {
          setPendingFeedbackSession(updatedSession);
        }
        return true;
      }

      const { data, error } = await supabase.rpc('remove_learner_from_class', {
        p_session_id: sessionId,
        p_reason: reason,
        p_actual_mins: actualMins,
      });

      if (error) {
        notifyError('ERR_SESSION_STATE', error, {
          rpc: 'remove_learner_from_class',
          session_id: sessionId,
          user_id: currentUser.id,
        });
        return false;
      }

      await triggerPushAlert({
        userId: target.learner_id,
        title: `Session Ended by Teacher`,
        body: `${currentUser.name} closed "${target.skill_name}" (${reason}). Unused credits were refunded.`,
        url: '/?tab=schedule',
        type: 'booking',
      });

      setActiveClassroomSessionId(null);
      if (data && Number(data.actual_mins || 0) > 0) {
        setPendingFeedbackSession({
          ...data,
          credits_held: Number(data.credits_held),
          credits_transferred: Number(data.credits_transferred),
        });
      }
      await loadSupabaseData(currentUser.id);
      return true;
    },
    [currentUser, isDemoMode, loadSupabaseData, sessions]
  );

  const blockLearner = useCallback(
    async (payload: {
      learnerId: string;
      sessionId: string | null;
      reasonCategory: string;
      reasonDetails: string;
    }) => {
      if (!currentUser) return false;

      if (isDemoMode || !supabase) {
        const newBlock: UserBlock = {
          id: `blk-${Date.now()}`,
          teacher_id: currentUser.id,
          blocked_learner_id: payload.learnerId,
          session_id: payload.sessionId,
          reason_category: payload.reasonCategory,
          reason_details: payload.reasonDetails,
          created_at: new Date().toISOString(),
        };
        setBlocks((prev) => [...prev, newBlock]);
        setSessions((prev) =>
          prev.map((s) =>
            s.teacher_id === currentUser.id &&
            s.learner_id === payload.learnerId &&
            (s.status === 'pending' || s.status === 'confirmed')
              ? {
                  ...s,
                  status: 'cancelled',
                  credits_transferred: 0,
                  termination_reason: `Blocked by teacher: ${payload.reasonCategory}`,
                }
              : s
          )
        );
        setActiveClassroomSessionId(null);
        return true;
      }

      const { error } = await supabase.rpc('block_learner', {
        p_blocked_learner_id: payload.learnerId,
        p_session_id: payload.sessionId,
        p_reason_category: payload.reasonCategory,
        p_reason_details: payload.reasonDetails,
      });

      if (error) {
        notifyError('ERR_SESSION_STATE', error, {
          rpc: 'block_learner',
          session_id: payload.sessionId,
          user_id: currentUser.id,
        });
        return false;
      }

      setActiveClassroomSessionId(null);
      await loadSupabaseData(currentUser.id);
      return true;
    },
    [currentUser, isDemoMode, loadSupabaseData]
  );

  const submitReview = useCallback(
    async (payload: {
      sessionId: string;
      revieweeId: string;
      rating: number;
      tags: string[];
      comment: string;
    }) => {
      if (!currentUser) return false;

      if (isDemoMode || !supabase) {
        const created: ReviewRecord = {
          id: `rev-${Date.now()}`,
          session_id: payload.sessionId,
          reviewer_id: currentUser.id,
          reviewee_id: payload.revieweeId,
          rating: payload.rating,
          tags: payload.tags,
          comment: payload.comment.trim(),
          created_at: new Date().toISOString(),
          reviewer_name: currentUser.name,
        };
        setReviews((prev) => [created, ...prev]);
        setMentors((prev) =>
          prev.map((m) => {
            if (m.id !== payload.revieweeId) return m;
            const totalScore = m.avg_rating * m.review_count + payload.rating;
            const nextCount = m.review_count + 1;
            return {
              ...m,
              review_count: nextCount,
              avg_rating: Number((totalScore / nextCount).toFixed(2)),
            };
          })
        );
        setPendingFeedbackSession(null);
        return true;
      }

      const { error } = await supabase.from('reviews').insert({
        session_id: payload.sessionId,
        reviewer_id: currentUser.id,
        reviewee_id: payload.revieweeId,
        rating: payload.rating,
        tags: payload.tags,
        comment: payload.comment.trim(),
      });

      if (error) {
        notifyError('ERR_VALIDATION', error, {
          table: 'reviews',
          session_id: payload.sessionId,
          user_id: currentUser.id,
        });
        return false;
      }

      await triggerPushAlert({
        userId: payload.revieweeId,
        title: `New ${payload.rating}★ Review Received`,
        body: `${currentUser.name} left feedback on your recent session.`,
        url: '/?tab=profile',
        type: 'review',
      });

      setPendingFeedbackSession(null);
      await loadSupabaseData(currentUser.id);
      return true;
    },
    [currentUser, isDemoMode, loadSupabaseData]
  );

  const sendMessage = useCallback(
    async (receiverId: string, content: string, sessionId?: string | null) => {
      if (!currentUser) return false;
      const trimmed = content.trim();
      if (!trimmed) return false;

      if (isBlockedPair(receiverId)) {
        notifyError(
          'ERR_TEACHER_BLOCKED',
          'Messaging is disabled because a permanent block exists between accounts.',
          { table: 'messages', user_id: currentUser.id }
        );
        return false;
      }

      if (isDemoMode || !supabase) {
        const created: ChatMessage = {
          id: `msg-${Date.now()}`,
          session_id: sessionId || null,
          sender_id: currentUser.id,
          receiver_id: receiverId,
          content: trimmed,
          read_at: null,
          created_at: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, created]);
        return true;
      }

      const { data, error } = await supabase
        .from('messages')
        .insert({
          session_id: sessionId || null,
          sender_id: currentUser.id,
          receiver_id: receiverId,
          content: trimmed,
        })
        .select()
        .single();

      if (error) {
        notifyError('ERR_TEACHER_BLOCKED', error, {
          table: 'messages',
          user_id: currentUser.id,
          session_id: sessionId || null,
        });
        return false;
      }

      if (data) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.id) ? prev : [...prev, data]
        );
      }

      await triggerPushAlert({
        userId: receiverId,
        title: `New message from ${currentUser.name}`,
        body: trimmed.slice(0, 90),
        url: '/?tab=messages',
        type: 'message',
      });

      return true;
    },
    [currentUser, isBlockedPair, isDemoMode]
  );

  const markThreadRead = useCallback(
    async (peerId: string) => {
      if (!currentUser) return;
      const nowIso = new Date().toISOString();
      setMessages((prev) =>
        prev.map((m) =>
          m.sender_id === peerId &&
          m.receiver_id === currentUser.id &&
          !m.read_at
            ? { ...m, read_at: nowIso }
            : m
        )
      );
      if (supabase && !isDemoMode) {
        await supabase
          .from('messages')
          .update({ read_at: nowIso })
          .eq('sender_id', peerId)
          .eq('receiver_id', currentUser.id)
          .is('read_at', null);
      }
    },
    [currentUser, isDemoMode]
  );

  const openChatWithPeer = useCallback((peerId: string) => {
    setActiveChatPeerId(peerId);
    setActiveTab('messages');
  }, []);

  const getPeerProfile = useCallback(
    (userId: string): UserProfile | undefined => {
      if (currentUser && userId === currentUser.id) return currentUser;
      return mentors.find((m) => m.id === userId);
    },
    [currentUser, mentors]
  );

  // Filter out mentors who permanently blocked the current user
  const visibleMentors = useMemo(() => {
    if (!currentUser) return mentors;
    return mentors.filter(
      (m) =>
        !blocks.some(
          (b) =>
            b.teacher_id === m.id && b.blocked_learner_id === currentUser.id
        )
    );
  }, [blocks, currentUser, mentors]);

  const recommendations = useMemo(() => {
    if (!currentUser) return [];
    return buildRecommendedNextSteps(
      learningLogs,
      visibleMentors,
      currentUser.id
    );
  }, [currentUser, learningLogs, visibleMentors]);

  const dismissFeedbackPrompt = useCallback(() => {
    setPendingFeedbackSession(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        loading,
        isDemoMode,
        isAuthenticated,
        isPasswordRecovery,
        needsOnboarding,
        currentUser,
        mySkills,
        mentors: visibleMentors,
        sessions,
        blocks,
        learningLogs,
        reviews,
        messages,
        recommendations,
        activeTab,
        setActiveTab,
        activeChatPeerId,
        openChatWithPeer,
        activeClassroomSessionId,
        setActiveClassroomSessionId,
        pendingFeedbackSession,
        dismissFeedbackPrompt,
        pushEnabled,
        signInWithGoogle,
        signInWithMagicLink,
        signInWithPassword,
        signUpWithPassword,
        resetPasswordForEmail,
        updateUserPassword,
        clearPasswordRecovery,
        enterDemoMode,
        signOut,
        completeOnboarding,
        updateProfileBio,
        addTeachableSkill,
        removeTeachableSkill,
        enablePushNotifications,
        bookSession,
        confirmSession,
        startLiveClass,
        completeSession,
        cancelSessionByLearner,
        removeLearnerFromClass,
        blockLearner,
        submitReview,
        sendMessage,
        markThreadRead,
        getPeerProfile,
        isBlockedPair,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
