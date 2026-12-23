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
  DEMO_PARTICIPANTS,
  DEMO_REVIEWS,
  DEMO_SESSIONS,
} from '../lib/demoData';
import { notifyError, notifySuccess } from '../lib/errors';
import {
  subscribeToWebPush,
  triggerPushAlert,
  type PushSubscribeResult,
} from '../lib/push';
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
import { generateMeetingUrl } from '../lib/video';
import type {
  ChatMessage,
  ExperienceLevel,
  LearningLog,
  MentorWithSkills,
  NavTab,
  ReviewRecord,
  SessionParticipant,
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
  sessionParticipants: SessionParticipant[];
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
  pushStatusNote: string | null;
  // Auth & Onboarding
  signInWithGoogle: () => Promise<void>;
  sendEmailOtp: (email: string) => Promise<boolean>;
  verifyEmailOtp: (email: string, token: string) => Promise<boolean>;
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
  exitDemoMode: () => void;
  signOut: () => Promise<void>;
  completeOnboarding: (payload: {
    name: string;
    bio: string;
    avatarUrl?: string | null;
    skillName: string;
    category: string;
    experienceLevel: ExperienceLevel;
  }) => Promise<boolean>;
  // Profile & Skills
  updateProfileBio: (
    name: string,
    bio: string,
    avatarUrl?: string | null
  ) => Promise<boolean>;
  updateAvatarUrl: (avatarUrl: string | null) => Promise<boolean>;
  addTeachableSkill: (payload: {
    skillName: string;
    category: string;
    experienceLevel: ExperienceLevel;
  }) => Promise<boolean>;
  removeTeachableSkill: (skillId: string) => Promise<void>;
  enablePushNotifications: () => Promise<PushSubscribeResult>;
  // Session Lifecycle, Group Seats & Reserved Credits
  bookSession: (payload: {
    teacherId: string;
    skillName: string;
    scheduledAt: string;
    estimatedMins: number;
    meetingUrl: string;
    sessionId?: string | null;
    maxLearners?: number;
  }) => Promise<boolean>;
  confirmSession: (sessionId: string, meetingUrl?: string) => Promise<boolean>;
  startLiveClass: (sessionId: string) => Promise<void>;
  completeSession: (sessionId: string, actualMins: number) => Promise<boolean>;
  cancelSessionWithRefund: (sessionId: string) => Promise<boolean>;
  cancelSessionByLearner: (sessionId: string) => Promise<boolean>;
  removeLearnerFromClass: (
    sessionId: string,
    reason: string,
    actualMins: number,
    learnerId?: string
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
  sendSessionChatMessage: (
    sessionId: string,
    content: string
  ) => Promise<boolean>;
  markThreadRead: (peerId: string) => Promise<void>;
  getPeerProfile: (userId: string) => UserProfile | undefined;
  getSessionParticipants: (sessionId: string) => SessionParticipant[];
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
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [mySkills, setMySkills] = useState<UserSkill[]>([]);
  const [mentors, setMentors] = useState<MentorWithSkills[]>([]);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [sessionParticipants, setSessionParticipants] = useState<
    SessionParticipant[]
  >([]);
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
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushStatusNote, setPushStatusNote] = useState<string | null>(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window)
    ) {
      return;
    }
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => reg?.pushManager?.getSubscription())
      .then((sub) => {
        if (sub && Notification.permission === 'granted') {
          setPushEnabled(true);
        }
      })
      .catch(() => {
        // Ignore silent check failure
      });
  }, []);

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
        participantsRes,
        blocksRes,
        logsRes,
        reviewsRes,
        messagesRes,
      ] = await Promise.all([
        supabase.from('users').select('*').eq('id', userId).single(),
        supabase.from('user_skills').select('*').eq('user_id', userId),
        supabase
          .from('public_profiles')
          .select('id, name, avatar_url, bio, avg_rating, review_count'),
        supabase.from('user_skills').select('*'),
        supabase
          .from('sessions')
          .select('*')
          .order('scheduled_at', { ascending: true }),
        supabase
          .from('session_participants')
          .select('*')
          .order('joined_at', { ascending: true }),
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
        const isSelf = u.id === userId && !profileRes.error && profileRes.data;
        usersMap.set(u.id, {
          id: u.id,
          name: u.name,
          avatar_url: u.avatar_url,
          bio: u.bio,
          credits: isSelf ? Number(profileRes.data.credits) : 0,
          avg_rating: Number(u.avg_rating ?? 0),
          review_count: Number(u.review_count ?? 0),
          is_flagged: isSelf ? Boolean(profileRes.data.is_flagged) : false,
        });
      });
      setAllUsers(Array.from(usersMap.values()));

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
            base_credits_earned: Number(s.base_credits_earned ?? 0),
            bonus_credits_earned: Number(s.bonus_credits_earned ?? 0),
            max_learners: Number(s.max_learners ?? 5),
          }))
        );
      }

      if (!participantsRes.error && participantsRes.data) {
        setSessionParticipants(
          participantsRes.data.map((sp) => ({
            ...sp,
            credits_held: Number(sp.credits_held),
            credits_transferred: Number(sp.credits_transferred),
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

  // Global Realtime WebSocket Subscriptions for Messages, Sessions & Group Participants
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
          setMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
          );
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
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'session_participants',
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
    setAllUsers([DEMO_CURRENT_USER, ...DEMO_MENTORS]);
    setMySkills(DEMO_MY_SKILLS);
    setMentors(DEMO_MENTORS);
    setSessions(DEMO_SESSIONS);
    setSessionParticipants(DEMO_PARTICIPANTS);
    setBlocks(DEMO_BLOCKS);
    setLearningLogs(DEMO_LEARNING_LOGS);
    setReviews(DEMO_REVIEWS);
    setMessages(DEMO_MESSAGES);
    setOnboardingDismissed(true);
    setActiveChatPeerId(DEMO_MENTORS[0].id);
  }, []);

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
    setIsAuthenticated(false);
    setCurrentUser(null);
    setAllUsers([]);
    setMySkills([]);
    setMentors([]);
    setSessions([]);
    setSessionParticipants([]);
    setBlocks([]);
    setLearningLogs([]);
    setReviews([]);
    setMessages([]);
    setActiveClassroomSessionId(null);
    setPendingFeedbackSession(null);
    setOnboardingDismissed(false);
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

  const sendEmailOtp = useCallback(async (email: string) => {
    if (!supabase) {
      notifyError(
        'ERR_AUTH',
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or use Demo mode.',
        { severity: 'toast' }
      );
      return false;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });
    if (error) {
      notifyError('ERR_AUTH', error, { severity: 'toast' });
      return false;
    }
    return true;
  }, []);

  const verifyEmailOtp = useCallback(async (email: string, token: string) => {
    if (!supabase) return false;
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'email',
    });
    if (error) {
      notifyError('ERR_AUTH', error, { severity: 'toast' });
      return false;
    }
    notifySuccess('Email Verified', 'Welcome to Skill Share!');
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
      if (
        data.user &&
        data.user.identities &&
        data.user.identities.length === 0
      ) {
        return {
          ok: false,
          error:
            'An account with this email already exists. Try signing in instead.',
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
      avatarUrl?: string | null;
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
                avatar_url:
                  payload.avatarUrl !== undefined
                    ? payload.avatarUrl
                    : prev.avatar_url,
                credits: 5.0,
              }
            : prev
        );
        setMySkills([newSkill]);
        setOnboardingDismissed(true);
        return true;
      }

      const updateFields: Record<string, unknown> = {
        name: payload.name.trim(),
        bio: payload.bio.trim(),
      };
      if (payload.avatarUrl !== undefined) {
        updateFields.avatar_url = payload.avatarUrl;
      }

      const { error: userErr } = await supabase
        .from('users')
        .update(updateFields)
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
    async (name: string, bio: string, avatarUrl?: string | null) => {
      if (!currentUser) return false;
      const resolvedAvatar =
        avatarUrl !== undefined ? avatarUrl : currentUser.avatar_url;

      if (isDemoMode || !supabase) {
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                name: name.trim(),
                bio: bio.trim(),
                avatar_url: resolvedAvatar,
              }
            : prev
        );
        return true;
      }
      const { error } = await supabase
        .from('users')
        .update({
          name: name.trim(),
          bio: bio.trim(),
          avatar_url: resolvedAvatar,
        })
        .eq('id', currentUser.id);
      if (error) {
        notifyError('ERR_UNKNOWN', error, {
          table: 'users',
          user_id: currentUser.id,
        });
        return false;
      }
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              name: name.trim(),
              bio: bio.trim(),
              avatar_url: resolvedAvatar,
            }
          : prev
      );
      notifySuccess('Profile Saved', 'Your public mentor profile is updated.');
      return true;
    },
    [currentUser, isDemoMode]
  );

  const updateAvatarUrl = useCallback(
    async (avatarUrl: string | null) => {
      if (!currentUser) return false;
      const previousAvatar = currentUser.avatar_url;
      setCurrentUser((prev) =>
        prev ? { ...prev, avatar_url: avatarUrl } : prev
      );

      if (isDemoMode || !supabase) {
        notifySuccess(
          'Profile Picture Updated',
          avatarUrl ? 'Your new DP is live.' : 'Using letter initials.'
        );
        return true;
      }

      try {
        const { error } = await supabase
          .from('users')
          .update({ avatar_url: avatarUrl })
          .eq('id', currentUser.id);

        if (error) {
          throw error;
        }

        setAllUsers((prev) =>
          prev.map((u) =>
            u.id === currentUser.id ? { ...u, avatar_url: avatarUrl } : u
          )
        );
        notifySuccess(
          'Profile Picture Updated',
          avatarUrl ? 'Saved to your profile.' : 'Using letter initials.'
        );
        return true;
      } catch (err) {
        setCurrentUser((prev) =>
          prev ? { ...prev, avatar_url: previousAvatar } : prev
        );
        notifyError('ERR_UNKNOWN', err, {
          table: 'users',
          user_id: currentUser.id,
        });
        return false;
      }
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
    if (!currentUser) {
      return {
        ok: false,
        status: 'error',
        message: 'Sign in to enable class reminder alerts.',
      } satisfies PushSubscribeResult;
    }
    if (isDemoMode) {
      const demoResult: PushSubscribeResult = {
        ok: true,
        status: 'enabled',
        message: 'Preview alerts enabled for this demo session.',
      };
      setPushEnabled(true);
      setPushStatusNote(demoResult.message);
      notifySuccess('Notifications Enabled', demoResult.message);
      return demoResult;
    }
    const result = await subscribeToWebPush(currentUser.id);
    setPushEnabled(result.ok);
    setPushStatusNote(result.message);
    return result;
  }, [currentUser, isDemoMode]);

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

  const getSessionParticipants = useCallback(
    (sessionId: string): SessionParticipant[] => {
      const list = sessionParticipants.filter(
        (sp) => sp.session_id === sessionId
      );
      if (list.length > 0) return list;
      const sess = sessions.find((s) => s.id === sessionId);
      if (!sess) return [];
      return [
        {
          id: `legacy-${sess.id}`,
          session_id: sess.id,
          learner_id: sess.learner_id,
          credits_held: sess.credits_held,
          credits_transferred: sess.credits_transferred,
          status:
            sess.status === 'completed'
              ? 'completed'
              : sess.status === 'removed_by_teacher'
                ? 'removed_by_teacher'
                : sess.status === 'cancelled'
                  ? 'cancelled'
                  : 'joined',
          termination_reason: sess.termination_reason,
          joined_at: sess.created_at || sess.scheduled_at,
        },
      ];
    },
    [sessionParticipants, sessions]
  );

  const bookSession = useCallback(
    async (payload: {
      teacherId: string;
      skillName: string;
      scheduledAt: string;
      estimatedMins: number;
      meetingUrl: string;
      sessionId?: string | null;
      maxLearners?: number;
    }) => {
      if (!currentUser) return false;

      if (isBlockedPair(payload.teacherId)) {
        notifyError(
          'ERR_TEACHER_BLOCKED',
          'You are blocked from booking classes with this teacher.',
          { user_id: currentUser.id, rpc: 'book_session_with_escrow' }
        );
        return false;
      }

      const escrowCredits = Number((payload.estimatedMins / 30).toFixed(2));
      const finalMeetingUrl =
        payload.meetingUrl.trim() || generateMeetingUrl(payload.skillName);

      if (isDemoMode || !supabase) {
        if (currentUser.credits < escrowCredits) {
          notifyError(
            'ERR_CREDIT_ESCROW',
            `Insufficient credits: need ${escrowCredits.toFixed(2)}, have ${currentUser.credits.toFixed(2)}.`,
            { user_id: currentUser.id, rpc: 'book_session_with_escrow' }
          );
          return false;
        }

        if (payload.sessionId) {
          const existing = sessions.find((s) => s.id === payload.sessionId);
          if (!existing) return false;
          const activeSeats = sessionParticipants.filter(
            (sp) =>
              sp.session_id === payload.sessionId && sp.status === 'joined'
          );
          if (activeSeats.some((sp) => sp.learner_id === currentUser.id)) {
            notifyError(
              'ERR_SESSION_STATE',
              'You already reserved a seat in this group class.',
              { session_id: payload.sessionId, rpc: 'book_session_with_escrow' }
            );
            return false;
          }
          if (activeSeats.length >= existing.max_learners) {
            notifyError(
              'ERR_SESSION_STATE',
              `Group class is full (${activeSeats.length} / ${existing.max_learners} seats filled).`,
              { session_id: payload.sessionId, rpc: 'book_session_with_escrow' }
            );
            return false;
          }

          setCurrentUser((prev) =>
            prev
              ? {
                  ...prev,
                  credits: Number((prev.credits - escrowCredits).toFixed(2)),
                }
              : prev
          );
          setSessions((prev) =>
            prev.map((s) =>
              s.id === payload.sessionId
                ? {
                    ...s,
                    credits_held: Number(
                      (s.credits_held + escrowCredits).toFixed(2)
                    ),
                  }
                : s
            )
          );
          setSessionParticipants((prev) => [
            ...prev,
            {
              id: `part-${Date.now()}`,
              session_id: payload.sessionId!,
              learner_id: currentUser.id,
              credits_held: escrowCredits,
              credits_transferred: 0,
              status: 'joined',
              termination_reason: null,
              joined_at: new Date().toISOString(),
            },
          ]);
          return true;
        }

        const newId = `sess-${Date.now()}`;
        const created: SessionRecord = {
          id: newId,
          teacher_id: payload.teacherId,
          learner_id: currentUser.id,
          skill_name: payload.skillName,
          scheduled_at: payload.scheduledAt,
          estimated_mins: payload.estimatedMins,
          actual_mins: null,
          credits_held: escrowCredits,
          credits_transferred: 0,
          base_credits_earned: 0,
          bonus_credits_earned: 0,
          max_learners: payload.maxLearners ?? 5,
          meeting_url: finalMeetingUrl,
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
        setSessionParticipants((prev) => [
          ...prev,
          {
            id: `part-${Date.now()}`,
            session_id: newId,
            learner_id: currentUser.id,
            credits_held: escrowCredits,
            credits_transferred: 0,
            status: 'joined',
            termination_reason: null,
            joined_at: new Date().toISOString(),
          },
        ]);
        return true;
      }

      const { data, error } = await supabase.rpc('book_session_with_escrow', {
        p_teacher_id: payload.teacherId,
        p_skill_name: payload.skillName,
        p_scheduled_at: payload.scheduledAt,
        p_estimated_mins: payload.estimatedMins,
        p_meeting_url: finalMeetingUrl,
        p_session_id: payload.sessionId || null,
        p_max_learners: payload.maxLearners ?? 5,
      });

      if (error) {
        notifyError('ERR_CREDIT_ESCROW', error, {
          rpc: 'book_session_with_escrow',
          session_id: payload.sessionId || null,
          user_id: currentUser.id,
        });
        return false;
      }

      await triggerPushAlert({
        userId: payload.teacherId,
        title: payload.sessionId
          ? `Learner Joined Group Class: ${payload.skillName}`
          : `New Class Request: ${payload.skillName}`,
        body: `${currentUser.name} reserved a seat (${payload.estimatedMins}m · ${escrowCredits.toFixed(2)} cr escrowed).`,
        url: '/?tab=schedule',
        type: 'booking',
      });

      if (data) {
        await loadSupabaseData(currentUser.id);
      }
      return true;
    },
    [
      currentUser,
      isBlockedPair,
      isDemoMode,
      loadSupabaseData,
      sessionParticipants,
      sessions,
    ]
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
        const enrolled = getSessionParticipants(sessionId).filter(
          (p) => p.status === 'joined'
        );
        await Promise.all(
          enrolled.map((p) =>
            triggerPushAlert({
              userId: p.learner_id,
              title: `Class Confirmed: ${target.skill_name}`,
              body: `${currentUser.name} confirmed your upcoming session.`,
              url: '/?tab=schedule',
              type: 'booking',
            })
          )
        );
      }

      await loadSupabaseData(currentUser.id);
      return true;
    },
    [
      currentUser,
      getSessionParticipants,
      isDemoMode,
      loadSupabaseData,
      sessions,
    ]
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
        const learnerRate = Number((clampedMins / 30).toFixed(2));
        const baseTeaching = Math.min(
          Number((target.estimated_mins / 30).toFixed(2)),
          learnerRate
        );
        const teachingBonus = clampedMins >= 5 ? baseTeaching : 0;
        const tutorPayout = Number((baseTeaching + teachingBonus).toFixed(2));

        const updatedSession: SessionRecord = {
          ...target,
          status: 'completed',
          actual_mins: clampedMins,
          credits_transferred: tutorPayout,
          base_credits_earned: baseTeaching,
          bonus_credits_earned: teachingBonus,
        };

        setSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? updatedSession : s))
        );

        const activeParts = getSessionParticipants(sessionId).filter(
          (p) => p.status === 'joined'
        );
        const myPart = activeParts.find((p) => p.learner_id === currentUser.id);

        setSessionParticipants((prev) =>
          prev.map((sp) => {
            if (sp.session_id !== sessionId || sp.status !== 'joined') return sp;
            const debit = Math.min(sp.credits_held, learnerRate);
            return {
              ...sp,
              status: 'completed',
              credits_transferred: debit,
            };
          })
        );

        setCurrentUser((prev) => {
          if (!prev) return prev;
          if (target.teacher_id === prev.id) {
            return {
              ...prev,
              credits: Number((prev.credits + tutorPayout).toFixed(2)),
            };
          }
          if (myPart) {
            const debit = Math.min(myPart.credits_held, learnerRate);
            const refund = Math.max(
              0,
              Number((myPart.credits_held - debit).toFixed(2))
            );
            return {
              ...prev,
              credits: Number((prev.credits + refund).toFixed(2)),
            };
          }
          return prev;
        });

        if (myPart) {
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

      const { data, error } = await supabase.rpc('settle_session_credits', {
        p_session_id: sessionId,
        p_actual_mins: Math.max(1, Math.round(actualMins)),
      });

      if (error) {
        notifyError('ERR_SESSION_STATE', error, {
          rpc: 'settle_session_credits',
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
          base_credits_earned: Number(data.base_credits_earned ?? 0),
          bonus_credits_earned: Number(data.bonus_credits_earned ?? 0),
          max_learners: Number(data.max_learners ?? 5),
        });
      }
      await loadSupabaseData(currentUser.id);
      return true;
    },
    [
      currentUser,
      getSessionParticipants,
      isDemoMode,
      loadSupabaseData,
      mentors,
      sessions,
    ]
  );

  const cancelSessionWithRefund = useCallback(
    async (sessionId: string) => {
      if (!currentUser) return false;
      const target = sessions.find((s) => s.id === sessionId);
      if (!target) return false;
      const isTeacher = target.teacher_id === currentUser.id;

      if (isDemoMode || !supabase) {
        if (isTeacher) {
          setSessionParticipants((prev) =>
            prev.map((sp) =>
              sp.session_id === sessionId && sp.status === 'joined'
                ? {
                    ...sp,
                    status: 'cancelled',
                    credits_held: 0,
                    termination_reason: 'Cancelled by teacher',
                  }
                : sp
            )
          );
          setSessions((prev) =>
            prev.map((s) =>
              s.id === sessionId
                ? {
                    ...s,
                    status: 'cancelled',
                    credits_held: 0,
                    credits_transferred: 0,
                    termination_reason: 'Cancelled by teacher',
                  }
                : s
            )
          );
        } else {
          const mySeat = getSessionParticipants(sessionId).find(
            (p) => p.learner_id === currentUser.id && p.status === 'joined'
          );
          const refundAmt = mySeat ? mySeat.credits_held : target.credits_held;
          const othersLeft = getSessionParticipants(sessionId).some(
            (p) => p.learner_id !== currentUser.id && p.status === 'joined'
          );

          setSessionParticipants((prev) =>
            prev.map((sp) =>
              sp.session_id === sessionId && sp.learner_id === currentUser.id
                ? {
                    ...sp,
                    status: 'cancelled',
                    credits_held: 0,
                    termination_reason: 'Cancelled by learner',
                  }
                : sp
            )
          );
          setSessions((prev) =>
            prev.map((s) =>
              s.id === sessionId
                ? othersLeft
                  ? {
                      ...s,
                      credits_held: Math.max(
                        0,
                        Number((s.credits_held - refundAmt).toFixed(2))
                      ),
                    }
                  : {
                      ...s,
                      status: 'cancelled',
                      credits_held: 0,
                      termination_reason: 'Cancelled by learner',
                    }
                : s
            )
          );
          setCurrentUser((prev) =>
            prev
              ? {
                  ...prev,
                  credits: Number((prev.credits + refundAmt).toFixed(2)),
                }
              : prev
          );
        }

        if (activeClassroomSessionId === sessionId) {
          setActiveClassroomSessionId(null);
        }
        notifySuccess(
          'Class Cancelled',
          'Reserved Credits have been refunded.'
        );
        return true;
      }

      const { error } = await supabase.rpc('cancel_session_with_refund', {
        p_session_id: sessionId,
      });

      if (error) {
        notifyError('ERR_SESSION_STATE', error, {
          rpc: 'cancel_session_with_refund',
          session_id: sessionId,
          user_id: currentUser.id,
        });
        return false;
      }

      if (activeClassroomSessionId === sessionId) {
        setActiveClassroomSessionId(null);
      }

      if (isTeacher) {
        const recipients = getSessionParticipants(sessionId).filter(
          (p) => p.status === 'joined'
        );
        await Promise.all(
          recipients.map((seat) =>
            triggerPushAlert({
              userId: seat.learner_id,
              title: `Class Cancelled: ${target.skill_name}`,
              body: `${currentUser.name} cancelled this class and your Reserved Credits were refunded.`,
              url: '/?tab=schedule',
              type: 'booking',
            })
          )
        );
      } else {
        await triggerPushAlert({
          userId: target.teacher_id,
          title: `Class Cancelled: ${target.skill_name}`,
          body: `${currentUser.name} cancelled their seat for the upcoming class.`,
          url: '/?tab=schedule',
          type: 'booking',
        });
      }

      await loadSupabaseData(currentUser.id);
      notifySuccess(
        'Class Cancelled',
        'Reserved Credits have been refunded.'
      );
      return true;
    },
    [
      activeClassroomSessionId,
      currentUser,
      getSessionParticipants,
      isDemoMode,
      loadSupabaseData,
      sessions,
    ]
  );

  const cancelSessionByLearner = cancelSessionWithRefund;

  const removeLearnerFromClass = useCallback(
    async (
      sessionId: string,
      reason: string,
      actualMins: number,
      learnerId?: string
    ) => {
      if (!currentUser) return false;
      const target = sessions.find((s) => s.id === sessionId);
      if (!target) return false;
      const targetLearnerId = learnerId || target.learner_id;

      if (isDemoMode || !supabase) {
        const effectiveMins =
          target.status === 'pending' ? 0 : Math.max(0, Math.round(actualMins));
        const part = getSessionParticipants(sessionId).find(
          (p) => p.learner_id === targetLearnerId && p.status === 'joined'
        );
        const held = part ? part.credits_held : target.credits_held;
        const transferred =
          effectiveMins > 0
            ? Math.min(held, Number((effectiveMins / 30).toFixed(2)))
            : 0;
        const remainingOthers = getSessionParticipants(sessionId).some(
          (p) => p.learner_id !== targetLearnerId && p.status === 'joined'
        );

        setSessionParticipants((prev) =>
          prev.map((sp) =>
            sp.session_id === sessionId && sp.learner_id === targetLearnerId
              ? {
                  ...sp,
                  status: 'removed_by_teacher',
                  credits_transferred: transferred,
                  termination_reason: reason.trim(),
                }
              : sp
          )
        );

        const updatedSession: SessionRecord = remainingOthers
          ? {
              ...target,
              credits_transferred: Number(
                (target.credits_transferred + transferred).toFixed(2)
              ),
              base_credits_earned: Number(
                (target.base_credits_earned + transferred).toFixed(2)
              ),
            }
          : {
              ...target,
              status: 'removed_by_teacher',
              actual_mins: effectiveMins,
              credits_transferred: Number(
                (target.credits_transferred + transferred).toFixed(2)
              ),
              base_credits_earned: Number(
                (target.base_credits_earned + transferred).toFixed(2)
              ),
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
        if (!remainingOthers) {
          setActiveClassroomSessionId(null);
          if (effectiveMins > 0) {
            setPendingFeedbackSession(updatedSession);
          }
        }
        return true;
      }

      const { data, error } = await supabase.rpc('remove_learner_from_class', {
        p_session_id: sessionId,
        p_reason: reason,
        p_actual_mins: actualMins,
        p_learner_id: targetLearnerId,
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
        userId: targetLearnerId,
        title: `Removed from Class`,
        body: `${currentUser.name} ended your seat in "${target.skill_name}" (${reason}). Unused credits were refunded.`,
        url: '/?tab=schedule',
        type: 'booking',
      });

      if (data && data.status === 'removed_by_teacher') {
        setActiveClassroomSessionId(null);
        if (Number(data.actual_mins || 0) > 0) {
          setPendingFeedbackSession({
            ...data,
            credits_held: Number(data.credits_held),
            credits_transferred: Number(data.credits_transferred),
            base_credits_earned: Number(data.base_credits_earned ?? 0),
            bonus_credits_earned: Number(data.bonus_credits_earned ?? 0),
            max_learners: Number(data.max_learners ?? 5),
          });
        }
      }
      await loadSupabaseData(currentUser.id);
      return true;
    },
    [
      currentUser,
      getSessionParticipants,
      isDemoMode,
      loadSupabaseData,
      sessions,
    ]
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
        setSessionParticipants((prev) =>
          prev.map((sp) =>
            sp.learner_id === payload.learnerId && sp.status === 'joined'
              ? {
                  ...sp,
                  status: 'cancelled',
                  termination_reason: `Blocked by teacher: ${payload.reasonCategory}`,
                }
              : sp
          )
        );
        setSessions((prev) =>
          prev.map((s) =>
            s.teacher_id === currentUser.id &&
            s.learner_id === payload.learnerId &&
            (s.status === 'pending' || s.status === 'confirmed') &&
            !getSessionParticipants(s.id).some(
              (p) => p.learner_id !== payload.learnerId && p.status === 'joined'
            )
              ? {
                  ...s,
                  status: 'cancelled',
                  credits_transferred: 0,
                  termination_reason: `Blocked by teacher: ${payload.reasonCategory}`,
                }
              : s
          )
        );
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

      await loadSupabaseData(currentUser.id);
      return true;
    },
    [currentUser, getSessionParticipants, isDemoMode, loadSupabaseData]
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

  const sendSessionChatMessage = useCallback(
    async (sessionId: string, content: string) => {
      if (!currentUser) return false;
      const trimmed = content.trim();
      if (!trimmed) return false;

      if (isDemoMode || !supabase) {
        const created: ChatMessage = {
          id: `msg-grp-${Date.now()}`,
          session_id: sessionId,
          sender_id: currentUser.id,
          receiver_id: null,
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
          session_id: sessionId,
          sender_id: currentUser.id,
          receiver_id: null,
          content: trimmed,
        })
        .select()
        .single();

      if (error) {
        notifyError('ERR_TEACHER_BLOCKED', error, {
          table: 'messages',
          session_id: sessionId,
          user_id: currentUser.id,
        });
        return false;
      }

      if (data) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.id) ? prev : [...prev, data]
        );
      }

      return true;
    },
    [currentUser, isDemoMode]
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
      return (
        allUsers.find((u) => u.id === userId) ||
        mentors.find((m) => m.id === userId)
      );
    },
    [allUsers, currentUser, mentors]
  );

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
        sessionParticipants,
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
        pushStatusNote,
        signInWithGoogle,
        sendEmailOtp,
        verifyEmailOtp,
        signInWithPassword,
        signUpWithPassword,
        resetPasswordForEmail,
        updateUserPassword,
        clearPasswordRecovery,
        enterDemoMode,
        exitDemoMode,
        signOut,
        completeOnboarding,
        updateProfileBio,
        updateAvatarUrl,
        addTeachableSkill,
        removeTeachableSkill,
        enablePushNotifications,
        bookSession,
        confirmSession,
        startLiveClass,
        completeSession,
        cancelSessionWithRefund,
        cancelSessionByLearner,
        removeLearnerFromClass,
        blockLearner,
        submitReview,
        sendMessage,
        sendSessionChatMessage,
        markThreadRead,
        getPeerProfile,
        getSessionParticipants,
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
