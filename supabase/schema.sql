-- ============================================================================
-- Skill Share PWA — Supabase PostgreSQL Schema, RLS, Triggers & Atomic RPCs
-- Zero-Budget Free Tier Architecture (Group Classes, 2x Tutor Credits, Live Chat)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLES (9 Core Tables)
-- ----------------------------------------------------------------------------

-- 1.1 users
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'New Learner',
  avatar_url TEXT,
  bio TEXT NOT NULL DEFAULT '',
  credits NUMERIC(10, 2) NOT NULL DEFAULT 5.00 CHECK (credits >= 0),
  avg_rating NUMERIC(3, 2) NOT NULL DEFAULT 0.00,
  review_count INTEGER NOT NULL DEFAULT 0,
  is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.2 user_skills (Teachable skills ONLY — no "want to learn" wishlist)
CREATE TABLE IF NOT EXISTS public.user_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  category TEXT NOT NULL,
  experience_level TEXT NOT NULL CHECK (
    experience_level IN ('Beginner-Friendly', 'Intermediate', 'Advanced', 'Expert')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, skill_name)
);

-- 1.3 sessions (Supports 1-on-1 and multi-learner group classes)
CREATE TABLE IF NOT EXISTS public.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  estimated_mins INTEGER NOT NULL CHECK (estimated_mins >= 10 AND estimated_mins <= 240),
  actual_mins INTEGER CHECK (actual_mins IS NULL OR actual_mins >= 0),
  credits_held NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (credits_held >= 0),
  credits_transferred NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (credits_transferred >= 0),
  base_credits_earned NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (base_credits_earned >= 0),
  bonus_credits_earned NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (bonus_credits_earned >= 0),
  max_learners INTEGER NOT NULL DEFAULT 5 CHECK (max_learners >= 1 AND max_learners <= 20),
  meeting_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'confirmed', 'completed', 'removed_by_teacher', 'cancelled')
  ),
  termination_reason TEXT,
  started_at TIMESTAMPTZ,
  reminder_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (teacher_id <> learner_id)
);

ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS max_learners INTEGER NOT NULL DEFAULT 5;
ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS base_credits_earned NUMERIC(10, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS bonus_credits_earned NUMERIC(10, 2) NOT NULL DEFAULT 0.00;

-- 1.4 session_participants (Multi-learner seats, escrow & per-seat moderation)
CREATE TABLE IF NOT EXISTS public.session_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  credits_held NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (credits_held >= 0),
  credits_transferred NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (credits_transferred >= 0),
  status TEXT NOT NULL DEFAULT 'joined' CHECK (
    status IN ('joined', 'completed', 'removed_by_teacher', 'cancelled')
  ),
  termination_reason TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, learner_id)
);

-- 1.5 user_blocks
CREATE TABLE IF NOT EXISTS public.user_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  blocked_learner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
  reason_category TEXT NOT NULL,
  reason_details TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (teacher_id, blocked_learner_id),
  CHECK (teacher_id <> blocked_learner_id)
);

-- 1.6 learning_logs
CREATE TABLE IF NOT EXISTS public.learning_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  skill_name TEXT NOT NULL,
  completed_count INTEGER NOT NULL DEFAULT 0 CHECK (completed_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, category, skill_name)
);

-- 1.7 reviews
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reviewee_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  tags TEXT[] NOT NULL DEFAULT '{}',
  comment TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, reviewer_id),
  CHECK (reviewer_id <> reviewee_id)
);

-- 1.8 messages (Supports both 1-on-1 DMs and nullable-receiver session group chat)
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.sessions(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(trim(content)) > 0 AND char_length(content) <= 2000),
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (receiver_id IS NULL OR sender_id <> receiver_id)
);

ALTER TABLE public.messages ALTER COLUMN receiver_id DROP NOT NULL;
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_check;
ALTER TABLE public.messages
  ADD CONSTRAINT messages_sender_receiver_chk
  CHECK (receiver_id IS NULL OR sender_id <> receiver_id);

-- 1.9 push_subscriptions
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  keys_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, endpoint)
);

-- Helpful Indexes
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON public.user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_category ON public.user_skills(category);
CREATE INDEX IF NOT EXISTS idx_sessions_teacher_status ON public.sessions(teacher_id, status);
CREATE INDEX IF NOT EXISTS idx_sessions_learner_status ON public.sessions(learner_id, status);
CREATE INDEX IF NOT EXISTS idx_sessions_scheduled_at ON public.sessions(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_session_participants_session ON public.session_participants(session_id, status);
CREATE INDEX IF NOT EXISTS idx_session_participants_learner ON public.session_participants(learner_id, status);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked ON public.user_blocks(blocked_learner_id);
CREATE INDEX IF NOT EXISTS idx_learning_logs_learner ON public.learning_logs(learner_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON public.reviews(reviewee_id);
CREATE INDEX IF NOT EXISTS idx_messages_participants ON public.messages(sender_id, receiver_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_session_created ON public.messages(session_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at);

-- Backfill participant rows for any legacy sessions created before session_participants
INSERT INTO public.session_participants (
  session_id,
  learner_id,
  credits_held,
  credits_transferred,
  status,
  termination_reason,
  joined_at
)
SELECT
  s.id,
  s.learner_id,
  s.credits_held,
  s.credits_transferred,
  CASE
    WHEN s.status IN ('pending', 'confirmed') THEN 'joined'
    WHEN s.status = 'completed' THEN 'completed'
    WHEN s.status = 'removed_by_teacher' THEN 'removed_by_teacher'
    ELSE 'cancelled'
  END,
  s.termination_reason,
  s.created_at
FROM public.sessions s
WHERE NOT EXISTS (
  SELECT 1 FROM public.session_participants sp
  WHERE sp.session_id = s.id AND sp.learner_id = s.learner_id
);

-- ----------------------------------------------------------------------------
-- 2. TRIGGERS & HELPER FUNCTIONS
-- ----------------------------------------------------------------------------

-- Auto-initialize new user profile with 5.00 starter credits (2.5 hours)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, name, avatar_url, credits)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data ->> 'full_name',
      NEW.raw_user_meta_data ->> 'name',
      split_part(COALESCE(NEW.email, 'Member'), '@', 1)
    ),
    NEW.raw_user_meta_data ->> 'avatar_url',
    5.00
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Protect sensitive financial/moderation columns from direct client UPDATEs
CREATE OR REPLACE FUNCTION public.protect_user_system_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND current_setting('app.allow_system_user_update', true) IS DISTINCT FROM 'true' THEN
    IF NEW.credits IS DISTINCT FROM OLD.credits
       OR NEW.avg_rating IS DISTINCT FROM OLD.avg_rating
       OR NEW.review_count IS DISTINCT FROM OLD.review_count
       OR NEW.is_flagged IS DISTINCT FROM OLD.is_flagged THEN
      RAISE EXCEPTION 'Direct modification of credits, ratings, or flags is not permitted'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_user_system_columns ON public.users;
CREATE TRIGGER trg_protect_user_system_columns
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_user_system_columns();

-- Recalculate public profile rating stats when reviews change
CREATE OR REPLACE FUNCTION public.recalculate_user_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target_user UUID;
BEGIN
  v_target_user := COALESCE(NEW.reviewee_id, OLD.reviewee_id);
  PERFORM set_config('app.allow_system_user_update', 'true', true);

  UPDATE public.users u
  SET
    avg_rating = COALESCE((
      SELECT ROUND(AVG(r.rating)::numeric, 2)
      FROM public.reviews r
      WHERE r.reviewee_id = v_target_user
    ), 0.00),
    review_count = (
      SELECT COUNT(*)::integer
      FROM public.reviews r
      WHERE r.reviewee_id = v_target_user
    ),
    updated_at = NOW()
  WHERE u.id = v_target_user;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS on_review_change ON public.reviews;
CREATE TRIGGER on_review_change
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.recalculate_user_rating();

-- Flag accounts that accumulate 3 or more blocks across distinct teachers
CREATE OR REPLACE FUNCTION public.check_multi_teacher_blocks()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_block_count INTEGER;
BEGIN
  SELECT COUNT(DISTINCT teacher_id)
  INTO v_block_count
  FROM public.user_blocks
  WHERE blocked_learner_id = NEW.blocked_learner_id;

  IF v_block_count >= 3 THEN
    PERFORM set_config('app.allow_system_user_update', 'true', true);
    UPDATE public.users
    SET is_flagged = TRUE, updated_at = NOW()
    WHERE id = NEW.blocked_learner_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_user_block_insert ON public.user_blocks;
CREATE TRIGGER on_user_block_insert
  AFTER INSERT ON public.user_blocks
  FOR EACH ROW
  EXECUTE FUNCTION public.check_multi_teacher_blocks();

-- ----------------------------------------------------------------------------
-- 3. EXPLICIT GRANTS & ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_skills TO authenticated;
REVOKE ALL ON public.sessions FROM authenticated;
GRANT SELECT ON public.sessions TO authenticated;
GRANT UPDATE (meeting_url) ON public.sessions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.session_participants TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_blocks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
REVOKE ALL ON public.messages FROM authenticated;
GRANT SELECT, INSERT ON public.messages TO authenticated;
GRANT UPDATE (read_at) ON public.messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- users (Strict private self-only SELECT; other peers read via public.public_profiles)
DROP POLICY IF EXISTS "users_select_not_blocked" ON public.users;
DROP POLICY IF EXISTS "users_select_own" ON public.users;
CREATE POLICY "users_select_own" ON public.users
  FOR SELECT TO authenticated
  USING (id = (select auth.uid()));

DROP POLICY IF EXISTS "users_update_own" ON public.users;
CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()));

-- Safe public profile projection exposing only non-private columns
-- Uses security_barrier without security_invoker so blocked users are filtered
-- while keeping credits and moderation flags strictly private on public.users.
CREATE OR REPLACE VIEW public.public_profiles
WITH (security_barrier = true)
AS
SELECT
  u.id,
  u.name,
  u.avatar_url,
  u.bio,
  u.avg_rating,
  u.review_count
FROM public.users u
WHERE u.id = (select auth.uid())
  OR NOT EXISTS (
    SELECT 1 FROM public.user_blocks b
    WHERE b.teacher_id = u.id
      AND b.blocked_learner_id = (select auth.uid())
  );

REVOKE ALL ON public.public_profiles FROM PUBLIC, anon;
GRANT SELECT ON public.public_profiles TO authenticated;

-- user_skills
DROP POLICY IF EXISTS "user_skills_select_not_blocked" ON public.user_skills;
CREATE POLICY "user_skills_select_not_blocked" ON public.user_skills
  FOR SELECT TO authenticated
  USING (
    user_id = (select auth.uid())
    OR NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE b.teacher_id = user_skills.user_id
        AND b.blocked_learner_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "user_skills_manage_own" ON public.user_skills;
CREATE POLICY "user_skills_manage_own" ON public.user_skills
  FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- sessions (Participants + visible open group classes for unblocked authenticated learners)
DROP POLICY IF EXISTS "sessions_select_participant" ON public.sessions;
CREATE POLICY "sessions_select_participant" ON public.sessions
  FOR SELECT TO authenticated
  USING (
    teacher_id = (select auth.uid())
    OR learner_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.session_participants sp
      WHERE sp.session_id = sessions.id
        AND sp.learner_id = (select auth.uid())
    )
    OR (
      status IN ('pending', 'confirmed')
      AND NOT EXISTS (
        SELECT 1 FROM public.user_blocks b
        WHERE b.teacher_id = sessions.teacher_id
          AND b.blocked_learner_id = (select auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "sessions_update_meeting_url" ON public.sessions;
CREATE POLICY "sessions_update_meeting_url" ON public.sessions
  FOR UPDATE TO authenticated
  USING (teacher_id = (select auth.uid()) AND status IN ('pending', 'confirmed'))
  WITH CHECK (teacher_id = (select auth.uid()) AND status IN ('pending', 'confirmed'));

-- session_participants
DROP POLICY IF EXISTS "session_participants_select_visible" ON public.session_participants;
CREATE POLICY "session_participants_select_visible" ON public.session_participants
  FOR SELECT TO authenticated
  USING (
    learner_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.sessions s
      WHERE s.id = session_participants.session_id
        AND (
          s.teacher_id = (select auth.uid())
          OR s.status IN ('pending', 'confirmed')
        )
    )
  );

-- user_blocks
DROP POLICY IF EXISTS "user_blocks_select_involved" ON public.user_blocks;
CREATE POLICY "user_blocks_select_involved" ON public.user_blocks
  FOR SELECT TO authenticated
  USING (
    teacher_id = (select auth.uid())
    OR blocked_learner_id = (select auth.uid())
  );

-- learning_logs
DROP POLICY IF EXISTS "learning_logs_select_own" ON public.learning_logs;
CREATE POLICY "learning_logs_select_own" ON public.learning_logs
  FOR SELECT TO authenticated
  USING (learner_id = (select auth.uid()));

-- reviews
DROP POLICY IF EXISTS "reviews_select_visible" ON public.reviews;
CREATE POLICY "reviews_select_visible" ON public.reviews
  FOR SELECT TO authenticated
  USING (
    reviewer_id = (select auth.uid())
    OR reviewee_id = (select auth.uid())
    OR NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE b.teacher_id = reviews.reviewee_id
        AND b.blocked_learner_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "reviews_insert_participant" ON public.reviews;
CREATE POLICY "reviews_insert_participant" ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    reviewer_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.sessions s
      WHERE s.id = reviews.session_id
        AND (
          s.status = 'completed'
          OR s.status = 'removed_by_teacher'
        )
        AND (
          (s.teacher_id = (select auth.uid()) AND (
            s.learner_id = reviews.reviewee_id
            OR EXISTS (
              SELECT 1 FROM public.session_participants sp
              WHERE sp.session_id = s.id AND sp.learner_id = reviews.reviewee_id
            )
          ))
          OR (
            s.teacher_id = reviews.reviewee_id
            AND (
              s.learner_id = (select auth.uid())
              OR EXISTS (
                SELECT 1 FROM public.session_participants sp
                WHERE sp.session_id = s.id
                  AND sp.learner_id = (select auth.uid())
                  AND sp.status IN ('completed', 'removed_by_teacher')
              )
            )
          )
        )
    )
  );

-- messages: 1-on-1 DMs + Instant Lockout Group Session Chat
DROP POLICY IF EXISTS "messages_select_participant" ON public.messages;
CREATE POLICY "messages_select_participant" ON public.messages
  FOR SELECT TO authenticated
  USING (
    (
      receiver_id IS NOT NULL
      AND (sender_id = (select auth.uid()) OR receiver_id = (select auth.uid()))
    )
    OR (
      session_id IS NOT NULL
      AND receiver_id IS NULL
      AND EXISTS (
        SELECT 1 FROM public.sessions s
        WHERE s.id = messages.session_id
          AND (
            s.teacher_id = (select auth.uid())
            OR EXISTS (
              SELECT 1 FROM public.session_participants sp
              WHERE sp.session_id = s.id
                AND sp.learner_id = (select auth.uid())
                AND sp.status IN ('joined', 'completed')
            )
          )
      )
    )
  );

DROP POLICY IF EXISTS "messages_insert_unblocked" ON public.messages;
CREATE POLICY "messages_insert_unblocked" ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = (select auth.uid())
    AND (
      (
        receiver_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM public.user_blocks b
          WHERE (b.teacher_id = receiver_id AND b.blocked_learner_id = sender_id)
             OR (b.teacher_id = sender_id AND b.blocked_learner_id = receiver_id)
        )
      )
      OR (
        session_id IS NOT NULL
        AND receiver_id IS NULL
        AND EXISTS (
          SELECT 1 FROM public.sessions s
          WHERE s.id = messages.session_id
            AND s.status IN ('pending', 'confirmed')
            AND (
              s.teacher_id = (select auth.uid())
              OR EXISTS (
                SELECT 1 FROM public.session_participants sp
                WHERE sp.session_id = s.id
                  AND sp.learner_id = (select auth.uid())
                  AND sp.status = 'joined'
              )
            )
        )
      )
    )
  );

DROP POLICY IF EXISTS "messages_update_read_receipt" ON public.messages;
CREATE POLICY "messages_update_read_receipt" ON public.messages
  FOR UPDATE TO authenticated
  USING (receiver_id = (select auth.uid()))
  WITH CHECK (receiver_id = (select auth.uid()));

-- push_subscriptions
DROP POLICY IF EXISTS "push_subscriptions_own" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_own" ON public.push_subscriptions
  FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 4. ATOMIC RPC FUNCTIONS (Escrow, Group Seats, 2x Tutor Credits, Moderation)
-- ----------------------------------------------------------------------------

-- 4A. Book Session OR Join Open Group Class with Atomic Escrow
CREATE OR REPLACE FUNCTION public.book_session_with_escrow(
  p_teacher_id UUID,
  p_skill_name TEXT,
  p_scheduled_at TIMESTAMPTZ,
  p_estimated_mins INTEGER,
  p_meeting_url TEXT DEFAULT '',
  p_session_id UUID DEFAULT NULL,
  p_max_learners INTEGER DEFAULT 5
)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_learner_id UUID := (select auth.uid());
  v_credits_needed NUMERIC(10, 2);
  v_learner_credits NUMERIC(10, 2);
  v_session public.sessions;
  v_active_seats INTEGER;
  v_effective_teacher UUID;
  v_effective_mins INTEGER;
BEGIN
  IF v_learner_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;

  -- Joining an existing group session
  IF p_session_id IS NOT NULL THEN
    SELECT * INTO v_session
    FROM public.sessions
    WHERE id = p_session_id
    FOR UPDATE;

    IF v_session IS NULL THEN
      RAISE EXCEPTION 'ERR_SESSION_STATE: Session not found' USING ERRCODE = 'P0001';
    END IF;

    IF v_session.status NOT IN ('pending', 'confirmed') THEN
      RAISE EXCEPTION 'ERR_SESSION_STATE: This class is no longer open for booking'
        USING ERRCODE = 'P0001';
    END IF;

    v_effective_teacher := v_session.teacher_id;
    v_effective_mins := v_session.estimated_mins;

    IF v_effective_teacher = v_learner_id THEN
      RAISE EXCEPTION 'ERR_SESSION_STATE: You are already the tutor of this class'
        USING ERRCODE = 'P0001';
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.user_blocks
      WHERE teacher_id = v_effective_teacher AND blocked_learner_id = v_learner_id
    ) THEN
      RAISE EXCEPTION 'ERR_TEACHER_BLOCKED: You are blocked from booking classes with this teacher'
        USING ERRCODE = 'P0002';
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.session_participants
      WHERE session_id = p_session_id
        AND learner_id = v_learner_id
        AND status IN ('joined', 'completed')
    ) THEN
      RAISE EXCEPTION 'ERR_SESSION_STATE: You have already reserved a seat in this class'
        USING ERRCODE = 'P0001';
    END IF;

    SELECT COUNT(*)::integer INTO v_active_seats
    FROM public.session_participants
    WHERE session_id = p_session_id
      AND status = 'joined';

    IF v_active_seats >= v_session.max_learners THEN
      RAISE EXCEPTION 'ERR_SESSION_STATE: Group class is full (% / % seats filled)',
        v_active_seats, v_session.max_learners
        USING ERRCODE = 'P0001';
    END IF;
  ELSE
    -- Creating a new session
    v_effective_teacher := p_teacher_id;
    v_effective_mins := p_estimated_mins;

    IF v_effective_teacher = v_learner_id THEN
      RAISE EXCEPTION 'ERR_SESSION_STATE: Cannot book a session with yourself'
        USING ERRCODE = 'P0001';
    END IF;

    IF v_effective_mins < 10 OR v_effective_mins > 240 THEN
      RAISE EXCEPTION 'ERR_SESSION_STATE: Duration must be between 10 and 240 minutes'
        USING ERRCODE = 'P0001';
    END IF;

    IF COALESCE(p_max_learners, 5) < 1 OR COALESCE(p_max_learners, 5) > 20 THEN
      RAISE EXCEPTION 'ERR_SESSION_STATE: Group size must be between 1 and 20 learners'
        USING ERRCODE = 'P0001';
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.user_blocks
      WHERE teacher_id = v_effective_teacher AND blocked_learner_id = v_learner_id
    ) THEN
      RAISE EXCEPTION 'ERR_TEACHER_BLOCKED: You are blocked from booking classes with this teacher'
        USING ERRCODE = 'P0002';
    END IF;
  END IF;

  v_credits_needed := ROUND((v_effective_mins / 30.0)::numeric, 2);

  -- Lock learner wallet
  SELECT credits INTO v_learner_credits
  FROM public.users
  WHERE id = v_learner_id
  FOR UPDATE;

  IF v_learner_credits IS NULL THEN
    RAISE EXCEPTION 'Learner profile not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_learner_credits < v_credits_needed THEN
    RAISE EXCEPTION 'ERR_CREDIT_ESCROW: Insufficient credits (need %, have %)',
      v_credits_needed, v_learner_credits
      USING ERRCODE = 'P0003';
  END IF;

  PERFORM set_config('app.allow_system_user_update', 'true', true);

  UPDATE public.users
  SET credits = ROUND((credits - v_credits_needed)::numeric, 2),
      updated_at = NOW()
  WHERE id = v_learner_id;

  IF p_session_id IS NULL THEN
    INSERT INTO public.sessions (
      teacher_id,
      learner_id,
      skill_name,
      scheduled_at,
      estimated_mins,
      credits_held,
      max_learners,
      meeting_url,
      status
    ) VALUES (
      v_effective_teacher,
      v_learner_id,
      p_skill_name,
      p_scheduled_at,
      v_effective_mins,
      v_credits_needed,
      COALESCE(p_max_learners, 5),
      COALESCE(trim(p_meeting_url), ''),
      'pending'
    )
    RETURNING * INTO v_session;
  ELSE
    UPDATE public.sessions
    SET credits_held = ROUND((credits_held + v_credits_needed)::numeric, 2),
        updated_at = NOW()
    WHERE id = p_session_id
    RETURNING * INTO v_session;
  END IF;

  INSERT INTO public.session_participants (
    session_id,
    learner_id,
    credits_held,
    credits_transferred,
    status,
    termination_reason
  ) VALUES (
    v_session.id,
    v_learner_id,
    v_credits_needed,
    0.00,
    'joined',
    NULL
  )
  ON CONFLICT (session_id, learner_id)
  DO UPDATE SET
    credits_held = EXCLUDED.credits_held,
    credits_transferred = 0.00,
    status = 'joined',
    termination_reason = NULL,
    joined_at = NOW();

  RETURN v_session;
END;
$$;

-- Backwards-compatible alias for book_session
CREATE OR REPLACE FUNCTION public.book_session(
  p_teacher_id UUID,
  p_skill_name TEXT,
  p_scheduled_at TIMESTAMPTZ,
  p_estimated_mins INTEGER,
  p_meeting_url TEXT DEFAULT ''
)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.book_session_with_escrow(
    p_teacher_id,
    p_skill_name,
    p_scheduled_at,
    p_estimated_mins,
    p_meeting_url,
    NULL,
    5
  );
END;
$$;

-- 4B. Confirm Session (Teacher)
CREATE OR REPLACE FUNCTION public.confirm_session(
  p_session_id UUID,
  p_meeting_url TEXT DEFAULT NULL
)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := (select auth.uid());
  v_session public.sessions;
BEGIN
  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_session.teacher_id <> v_uid THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only the teacher can confirm this request'
      USING ERRCODE = '42501';
  END IF;

  IF v_session.status <> 'pending' THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session is no longer pending'
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.sessions
  SET status = 'confirmed',
      meeting_url = COALESCE(NULLIF(trim(p_meeting_url), ''), meeting_url),
      updated_at = NOW()
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  RETURN v_session;
END;
$$;

-- 4C. Start Live Classroom Timer
CREATE OR REPLACE FUNCTION public.start_session(p_session_id UUID)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := (select auth.uid());
  v_session public.sessions;
BEGIN
  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_uid <> v_session.teacher_id
     AND v_uid <> v_session.learner_id
     AND NOT EXISTS (
       SELECT 1 FROM public.session_participants sp
       WHERE sp.session_id = p_session_id AND sp.learner_id = v_uid AND sp.status = 'joined'
     ) THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Not a participant of this session'
      USING ERRCODE = '42501';
  END IF;

  IF v_session.status <> 'confirmed' THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session must be confirmed before starting'
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.sessions
  SET started_at = COALESCE(started_at, NOW()),
      updated_at = NOW()
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  RETURN v_session;
END;
$$;

-- 4D. Settle Session Credits (Standard 1x learner debit + 2x Tutor Credits when actual_mins >= 5)
CREATE OR REPLACE FUNCTION public.settle_session_credits(
  p_session_id UUID,
  p_actual_mins INTEGER
)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := (select auth.uid());
  v_session public.sessions;
  v_effective_mins INTEGER;
  v_learner_rate NUMERIC(10, 2);
  v_base_teaching NUMERIC(10, 2);
  v_teaching_bonus NUMERIC(10, 2);
  v_tutor_payout NUMERIC(10, 2);
  v_total_learner_debit NUMERIC(10, 2) := 0.00;
  v_part RECORD;
  v_part_debit NUMERIC(10, 2);
  v_part_refund NUMERIC(10, 2);
  v_category TEXT;
  v_had_participants BOOLEAN := FALSE;
BEGIN
  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_uid <> v_session.teacher_id
     AND v_uid <> v_session.learner_id
     AND NOT EXISTS (
       SELECT 1 FROM public.session_participants sp
       WHERE sp.session_id = p_session_id AND sp.learner_id = v_uid AND sp.status = 'joined'
     ) THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only active participants can complete the session'
      USING ERRCODE = '42501';
  END IF;

  IF v_session.status <> 'confirmed' THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only confirmed sessions can be settled'
      USING ERRCODE = 'P0001';
  END IF;

  v_effective_mins := GREATEST(COALESCE(p_actual_mins, 1), 1);
  v_learner_rate := ROUND((v_effective_mins / 30.0)::numeric, 2);

  -- Lock involved user rows in deterministic UUID order to prevent deadlocks
  PERFORM 1 FROM public.users
  WHERE id = v_session.teacher_id
     OR id = v_session.learner_id
     OR id IN (SELECT learner_id FROM public.session_participants WHERE session_id = p_session_id)
  ORDER BY id
  FOR UPDATE;

  SELECT COALESCE(
    (SELECT category FROM public.user_skills
     WHERE user_id = v_session.teacher_id AND skill_name = v_session.skill_name
     LIMIT 1),
    'General'
  ) INTO v_category;

  PERFORM set_config('app.allow_system_user_update', 'true', true);

  FOR v_part IN
    SELECT * FROM public.session_participants
    WHERE session_id = p_session_id AND status = 'joined'
    FOR UPDATE
  LOOP
    v_had_participants := TRUE;
    v_part_debit := LEAST(v_part.credits_held, v_learner_rate);
    v_part_refund := GREATEST(0.00, ROUND((v_part.credits_held - v_part_debit)::numeric, 2));
    v_total_learner_debit := v_total_learner_debit + v_part_debit;

    IF v_part_refund > 0 THEN
      UPDATE public.users
      SET credits = ROUND((credits + v_part_refund)::numeric, 2),
          updated_at = NOW()
      WHERE id = v_part.learner_id;
    END IF;

    UPDATE public.session_participants
    SET status = 'completed',
        credits_transferred = v_part_debit
    WHERE id = v_part.id;

    INSERT INTO public.learning_logs (learner_id, category, skill_name, completed_count, updated_at)
    VALUES (v_part.learner_id, v_category, v_session.skill_name, 1, NOW())
    ON CONFLICT (learner_id, category, skill_name)
    DO UPDATE SET
      completed_count = public.learning_logs.completed_count + 1,
      updated_at = NOW();
  END LOOP;

  -- Legacy 1-on-1 fallback if no session_participants row existed
  IF NOT v_had_participants THEN
    v_part_debit := LEAST(v_session.credits_held, v_learner_rate);
    v_part_refund := GREATEST(0.00, ROUND((v_session.credits_held - v_part_debit)::numeric, 2));
    v_total_learner_debit := v_part_debit;

    IF v_part_refund > 0 THEN
      UPDATE public.users
      SET credits = ROUND((credits + v_part_refund)::numeric, 2),
          updated_at = NOW()
      WHERE id = v_session.learner_id;
    END IF;

    INSERT INTO public.learning_logs (learner_id, category, skill_name, completed_count, updated_at)
    VALUES (v_session.learner_id, v_category, v_session.skill_name, 1, NOW())
    ON CONFLICT (learner_id, category, skill_name)
    DO UPDATE SET
      completed_count = public.learning_logs.completed_count + 1,
      updated_at = NOW();
  END IF;

  -- 2x Tutor Credits: 1x Base Teaching + 1x Teaching Bonus when actual_mins >= 5
  v_base_teaching := LEAST(
    ROUND((v_session.estimated_mins / 30.0)::numeric, 2),
    v_learner_rate
  );
  v_teaching_bonus := CASE
    WHEN v_effective_mins >= 5 THEN v_base_teaching
    ELSE 0.00
  END;
  v_tutor_payout := ROUND((v_base_teaching + v_teaching_bonus)::numeric, 2);

  UPDATE public.users
  SET credits = ROUND((credits + v_tutor_payout)::numeric, 2),
      updated_at = NOW()
  WHERE id = v_session.teacher_id;

  UPDATE public.sessions
  SET status = 'completed',
      actual_mins = v_effective_mins,
      credits_transferred = v_tutor_payout,
      base_credits_earned = v_base_teaching,
      bonus_credits_earned = v_teaching_bonus,
      updated_at = NOW()
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  RETURN v_session;
END;
$$;

-- Alias complete_session -> settle_session_credits
CREATE OR REPLACE FUNCTION public.complete_session(
  p_session_id UUID,
  p_actual_mins INTEGER
)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.settle_session_credits(p_session_id, p_actual_mins);
END;
$$;

-- 4E. Remove Learner from Class (Per-learner mid-call or pending removal without interrupting others)
CREATE OR REPLACE FUNCTION public.remove_learner_from_class(
  p_session_id UUID,
  p_reason TEXT,
  p_actual_mins INTEGER DEFAULT 0,
  p_learner_id UUID DEFAULT NULL
)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := (select auth.uid());
  v_session public.sessions;
  v_target_learner UUID;
  v_part public.session_participants;
  v_transferred NUMERIC(10, 2) := 0.00;
  v_refund NUMERIC(10, 2) := 0.00;
  v_effective_mins INTEGER;
  v_remaining_active INTEGER := 0;
  v_category TEXT;
BEGIN
  IF char_length(trim(COALESCE(p_reason, ''))) < 3 THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: A mandatory termination reason is required'
      USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_session.teacher_id <> v_uid THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only the teacher can remove a learner from class'
      USING ERRCODE = '42501';
  END IF;

  IF v_session.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session is already closed'
      USING ERRCODE = 'P0001';
  END IF;

  v_target_learner := COALESCE(p_learner_id, v_session.learner_id);

  SELECT * INTO v_part
  FROM public.session_participants
  WHERE session_id = p_session_id
    AND learner_id = v_target_learner
    AND status = 'joined'
  FOR UPDATE;

  PERFORM 1 FROM public.users
  WHERE id IN (v_session.teacher_id, v_target_learner)
  ORDER BY id
  FOR UPDATE;

  v_effective_mins := CASE
    WHEN v_session.status = 'pending' THEN 0
    ELSE GREATEST(COALESCE(p_actual_mins, 0), 0)
  END;

  IF v_part IS NOT NULL THEN
    IF v_effective_mins > 0 THEN
      v_transferred := LEAST(
        v_part.credits_held,
        ROUND((v_effective_mins / 30.0)::numeric, 2)
      );
    END IF;
    v_refund := GREATEST(0.00, ROUND((v_part.credits_held - v_transferred)::numeric, 2));

    UPDATE public.session_participants
    SET status = 'removed_by_teacher',
        credits_transferred = v_transferred,
        termination_reason = trim(p_reason)
    WHERE id = v_part.id;
  ELSE
    IF v_effective_mins > 0 THEN
      v_transferred := LEAST(
        v_session.credits_held,
        ROUND((v_effective_mins / 30.0)::numeric, 2)
      );
    END IF;
    v_refund := GREATEST(0.00, ROUND((v_session.credits_held - v_transferred)::numeric, 2));
  END IF;

  IF v_transferred > 0 OR v_refund > 0 THEN
    PERFORM set_config('app.allow_system_user_update', 'true', true);
  END IF;

  IF v_transferred > 0 THEN
    UPDATE public.users
    SET credits = ROUND((credits + v_transferred)::numeric, 2),
        updated_at = NOW()
    WHERE id = v_session.teacher_id;
  END IF;

  IF v_refund > 0 THEN
    UPDATE public.users
    SET credits = ROUND((credits + v_refund)::numeric, 2),
        updated_at = NOW()
    WHERE id = v_target_learner;
  END IF;

  IF v_effective_mins > 0 THEN
    SELECT COALESCE(
      (SELECT category FROM public.user_skills
       WHERE user_id = v_session.teacher_id AND skill_name = v_session.skill_name
       LIMIT 1),
      'General'
    ) INTO v_category;

    INSERT INTO public.learning_logs (learner_id, category, skill_name, completed_count, updated_at)
    VALUES (v_target_learner, v_category, v_session.skill_name, 1, NOW())
    ON CONFLICT (learner_id, category, skill_name)
    DO UPDATE SET
      completed_count = public.learning_logs.completed_count + 1,
      updated_at = NOW();
  END IF;

  SELECT COUNT(*)::integer INTO v_remaining_active
  FROM public.session_participants
  WHERE session_id = p_session_id AND status = 'joined';

  -- Only close the whole session if no other learners remain active
  IF v_remaining_active = 0 THEN
    UPDATE public.sessions
    SET status = 'removed_by_teacher',
        actual_mins = v_effective_mins,
        credits_transferred = ROUND((credits_transferred + v_transferred)::numeric, 2),
        base_credits_earned = ROUND((base_credits_earned + v_transferred)::numeric, 2),
        termination_reason = trim(p_reason),
        updated_at = NOW()
    WHERE id = p_session_id
    RETURNING * INTO v_session;
  ELSE
    UPDATE public.sessions
    SET credits_transferred = ROUND((credits_transferred + v_transferred)::numeric, 2),
        base_credits_earned = ROUND((base_credits_earned + v_transferred)::numeric, 2),
        updated_at = NOW()
    WHERE id = p_session_id
    RETURNING * INTO v_session;
  END IF;

  RETURN v_session;
END;
$$;

-- 4F. Cancel Session by Learner (Full Escrow Refund for their seat)
CREATE OR REPLACE FUNCTION public.cancel_session_by_learner(p_session_id UUID)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := (select auth.uid());
  v_session public.sessions;
  v_part public.session_participants;
  v_refund NUMERIC(10, 2) := 0.00;
  v_remaining_active INTEGER := 0;
BEGIN
  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_session.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only upcoming sessions can be cancelled'
      USING ERRCODE = 'P0001';
  END IF;

  IF v_session.started_at IS NOT NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Cannot cancel a class already in progress'
      USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_part
  FROM public.session_participants
  WHERE session_id = p_session_id
    AND learner_id = v_uid
    AND status = 'joined'
  FOR UPDATE;

  IF v_part IS NULL AND v_session.learner_id <> v_uid THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only an enrolled learner can cancel this booking'
      USING ERRCODE = '42501';
  END IF;

  IF v_part IS NOT NULL THEN
    v_refund := v_part.credits_held;
    UPDATE public.session_participants
    SET status = 'cancelled',
        credits_transferred = 0.00,
        termination_reason = 'Cancelled by learner'
    WHERE id = v_part.id;
  ELSE
    v_refund := v_session.credits_held;
  END IF;

  PERFORM set_config('app.allow_system_user_update', 'true', true);

  IF v_refund > 0 THEN
    UPDATE public.users
    SET credits = ROUND((credits + v_refund)::numeric, 2),
        updated_at = NOW()
    WHERE id = v_uid;
  END IF;

  SELECT COUNT(*)::integer INTO v_remaining_active
  FROM public.session_participants
  WHERE session_id = p_session_id AND status = 'joined';

  IF v_remaining_active = 0 THEN
    UPDATE public.sessions
    SET status = 'cancelled',
        credits_held = 0.00,
        credits_transferred = 0.00,
        termination_reason = 'Cancelled by learner',
        updated_at = NOW()
    WHERE id = p_session_id
    RETURNING * INTO v_session;
  ELSE
    UPDATE public.sessions
    SET credits_held = GREATEST(0.00, ROUND((credits_held - v_refund)::numeric, 2)),
        updated_at = NOW()
    WHERE id = p_session_id
    RETURNING * INTO v_session;
  END IF;

  RETURN v_session;
END;
$$;

-- 4F-2. Unified Cancel Class + Safe Refund RPC (Teacher or Learner, Pending or Confirmed)
CREATE OR REPLACE FUNCTION public.cancel_session_with_refund(p_session_id UUID)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := (select auth.uid());
  v_session public.sessions;
  v_part public.session_participants;
  v_seat RECORD;
  v_refund NUMERIC(10, 2) := 0.00;
  v_refunded_any BOOLEAN := FALSE;
  v_remaining_active INTEGER := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_session.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only pending or confirmed classes can be cancelled'
      USING ERRCODE = 'P0001';
  END IF;

  PERFORM set_config('app.allow_system_user_update', 'true', true);

  IF v_session.teacher_id = v_uid THEN
    -- Teacher cancels the entire session: refund every active learner seat
    FOR v_seat IN
      SELECT * FROM public.session_participants
      WHERE session_id = p_session_id
        AND status = 'joined'
      FOR UPDATE
    LOOP
      v_refunded_any := TRUE;
      IF v_seat.credits_held > 0 THEN
        UPDATE public.users
        SET credits = ROUND((credits + v_seat.credits_held)::numeric, 2),
            updated_at = NOW()
        WHERE id = v_seat.learner_id;
      END IF;

      UPDATE public.session_participants
      SET status = 'cancelled',
          credits_held = 0.00,
          credits_transferred = 0.00,
          termination_reason = 'Cancelled by teacher'
      WHERE id = v_seat.id;
    END LOOP;

    -- Fallback for legacy sessions without session_participants rows
    IF NOT v_refunded_any AND v_session.credits_held > 0 THEN
      UPDATE public.users
      SET credits = ROUND((credits + v_session.credits_held)::numeric, 2),
          updated_at = NOW()
      WHERE id = v_session.learner_id;
    END IF;

    UPDATE public.sessions
    SET status = 'cancelled',
        credits_held = 0.00,
        credits_transferred = 0.00,
        termination_reason = 'Cancelled by teacher',
        updated_at = NOW()
    WHERE id = p_session_id
    RETURNING * INTO v_session;

    RETURN v_session;
  END IF;

  -- Learner cancels their seat (or legacy 1-on-1 session)
  SELECT * INTO v_part
  FROM public.session_participants
  WHERE session_id = p_session_id
    AND learner_id = v_uid
    AND status = 'joined'
  FOR UPDATE;

  IF v_part IS NULL AND v_session.learner_id <> v_uid THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only the teacher or an enrolled learner can cancel this class'
      USING ERRCODE = '42501';
  END IF;

  IF v_part IS NOT NULL THEN
    v_refund := v_part.credits_held;
    UPDATE public.session_participants
    SET status = 'cancelled',
        credits_held = 0.00,
        credits_transferred = 0.00,
        termination_reason = 'Cancelled by learner'
    WHERE id = v_part.id;
  ELSE
    v_refund := v_session.credits_held;
  END IF;

  IF v_refund > 0 THEN
    UPDATE public.users
    SET credits = ROUND((credits + v_refund)::numeric, 2),
        updated_at = NOW()
    WHERE id = v_uid;
  END IF;

  SELECT COUNT(*)::integer INTO v_remaining_active
  FROM public.session_participants
  WHERE session_id = p_session_id AND status = 'joined';

  IF v_remaining_active = 0 THEN
    UPDATE public.sessions
    SET status = 'cancelled',
        credits_held = 0.00,
        credits_transferred = 0.00,
        termination_reason = 'Cancelled by learner',
        updated_at = NOW()
    WHERE id = p_session_id
    RETURNING * INTO v_session;
  ELSE
    UPDATE public.sessions
    SET credits_held = GREATEST(0.00, ROUND((credits_held - v_refund)::numeric, 2)),
        updated_at = NOW()
    WHERE id = p_session_id
    RETURNING * INTO v_session;
  END IF;

  RETURN v_session;
END;
$$;

-- 4G. Permanent Block + Auto-Cancel Learner Seats/Pending Sessions with Full Refund
CREATE OR REPLACE FUNCTION public.block_learner(
  p_blocked_learner_id UUID,
  p_session_id UUID DEFAULT NULL,
  p_reason_category TEXT DEFAULT 'Safety & Conduct',
  p_reason_details TEXT DEFAULT ''
)
RETURNS public.user_blocks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_teacher_id UUID := (select auth.uid());
  v_block public.user_blocks;
  v_seat RECORD;
  v_total_refund NUMERIC(10, 2) := 0.00;
  v_remaining_active INTEGER := 0;
BEGIN
  IF v_teacher_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;

  IF v_teacher_id = p_blocked_learner_id THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Cannot block yourself' USING ERRCODE = 'P0001';
  END IF;

  IF char_length(trim(COALESCE(p_reason_category, ''))) < 2 THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: A documented block reason is required'
      USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.user_blocks (
    teacher_id,
    blocked_learner_id,
    session_id,
    reason_category,
    reason_details
  )
  VALUES (
    v_teacher_id,
    p_blocked_learner_id,
    p_session_id,
    trim(p_reason_category),
    COALESCE(trim(p_reason_details), '')
  )
  ON CONFLICT (teacher_id, blocked_learner_id)
  DO UPDATE SET
    reason_category = EXCLUDED.reason_category,
    reason_details = EXCLUDED.reason_details,
    session_id = COALESCE(EXCLUDED.session_id, public.user_blocks.session_id)
  RETURNING * INTO v_block;

  -- Cancel all active participant seats between this teacher and blocked learner
  FOR v_seat IN
    SELECT sp.id AS participant_id, sp.session_id, sp.credits_held
    FROM public.session_participants sp
    JOIN public.sessions s ON s.id = sp.session_id
    WHERE s.teacher_id = v_teacher_id
      AND sp.learner_id = p_blocked_learner_id
      AND sp.status = 'joined'
      AND s.status IN ('pending', 'confirmed')
    FOR UPDATE
  LOOP
    v_total_refund := v_total_refund + v_seat.credits_held;

    UPDATE public.session_participants
    SET status = 'cancelled',
        credits_transferred = 0.00,
        termination_reason = 'Blocked by teacher: ' || trim(p_reason_category)
    WHERE id = v_seat.participant_id;

    SELECT COUNT(*)::integer INTO v_remaining_active
    FROM public.session_participants
    WHERE session_id = v_seat.session_id AND status = 'joined';

    IF v_remaining_active = 0 THEN
      UPDATE public.sessions
      SET status = 'cancelled',
          credits_transferred = 0.00,
          termination_reason = 'Blocked by teacher: ' || trim(p_reason_category),
          updated_at = NOW()
      WHERE id = v_seat.session_id;
    END IF;
  END LOOP;

  IF v_total_refund > 0 THEN
    PERFORM set_config('app.allow_system_user_update', 'true', true);
    UPDATE public.users
    SET credits = ROUND((credits + v_total_refund)::numeric, 2),
        updated_at = NOW()
    WHERE id = p_blocked_learner_id;
  END IF;

  RETURN v_block;
END;
$$;

-- 4H. Auto-prune messages older than 90 days
CREATE OR REPLACE FUNCTION public.prune_old_messages()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  DELETE FROM public.messages
  WHERE created_at < NOW() - INTERVAL '90 days';

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. SUPABASE REALTIME & EXPLICIT FUNCTION GRANTS
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.session_participants;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

GRANT EXECUTE ON FUNCTION public.book_session_with_escrow(UUID, TEXT, TIMESTAMPTZ, INTEGER, TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.book_session(UUID, TEXT, TIMESTAMPTZ, INTEGER, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_session(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_session(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.settle_session_credits(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_session(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_learner_from_class(UUID, TEXT, INTEGER, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_session_by_learner(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_session_with_refund(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.block_learner(UUID, UUID, TEXT, TEXT) TO authenticated;
