-- ============================================================================
-- Skill Share PWA — Supabase PostgreSQL Schema, RLS, Triggers & Atomic RPCs
-- Zero-Budget Free Tier Architecture
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLES (8 Core Tables)
-- ----------------------------------------------------------------------------

-- 4.1 users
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

-- 4.2 user_skills (Teachable skills ONLY — no "want to learn" wishlist)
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

-- 4.3 sessions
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

-- 4.4 user_blocks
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

-- 4.5 learning_logs
CREATE TABLE IF NOT EXISTS public.learning_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  skill_name TEXT NOT NULL,
  completed_count INTEGER NOT NULL DEFAULT 0 CHECK (completed_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (learner_id, category, skill_name)
);

-- 4.6 reviews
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

-- 4.7 messages
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(trim(content)) > 0 AND char_length(content) <= 2000),
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (sender_id <> receiver_id)
);

-- 4.8 push_subscriptions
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
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked ON public.user_blocks(blocked_learner_id);
CREATE INDEX IF NOT EXISTS idx_learning_logs_learner ON public.learning_logs(learner_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON public.reviews(reviewee_id);
CREATE INDEX IF NOT EXISTS idx_messages_participants ON public.messages(sender_id, receiver_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at);

-- ----------------------------------------------------------------------------
-- 2. TRIGGERS & HELPER FUNCTIONS
-- ----------------------------------------------------------------------------

-- Auto-initialize new user profile with 5.0 starter credits (2.5 hours)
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
  -- Block direct client updates (role is 'authenticated'/'anon'), while allowing
  -- trusted SECURITY DEFINER RPCs/triggers and service_role operations.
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
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- users: blocked learners cannot view a teacher's profile
CREATE POLICY "users_select_not_blocked" ON public.users
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE b.teacher_id = users.id
        AND b.blocked_learner_id = auth.uid()
    )
  );

CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- user_skills: blocked learners cannot view a teacher's skills
CREATE POLICY "user_skills_select_not_blocked" ON public.user_skills
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE b.teacher_id = user_skills.user_id
        AND b.blocked_learner_id = auth.uid()
    )
  );

CREATE POLICY "user_skills_manage_own" ON public.user_skills
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- sessions: only teacher or learner can read; state transitions happen via RPCs
CREATE POLICY "sessions_select_participant" ON public.sessions
  FOR SELECT TO authenticated
  USING (teacher_id = auth.uid() OR learner_id = auth.uid());

CREATE POLICY "sessions_update_meeting_url" ON public.sessions
  FOR UPDATE TO authenticated
  USING (teacher_id = auth.uid() AND status IN ('pending', 'confirmed'))
  WITH CHECK (teacher_id = auth.uid() AND status IN ('pending', 'confirmed'));

-- user_blocks: teacher sees blocks they created; learner sees blocks targeting them
CREATE POLICY "user_blocks_select_involved" ON public.user_blocks
  FOR SELECT TO authenticated
  USING (teacher_id = auth.uid() OR blocked_learner_id = auth.uid());

-- learning_logs: learner views their own logs
CREATE POLICY "learning_logs_select_own" ON public.learning_logs
  FOR SELECT TO authenticated
  USING (learner_id = auth.uid());

-- reviews: visible if user is not blocked by reviewee; insertable by participants of settled sessions
CREATE POLICY "reviews_select_visible" ON public.reviews
  FOR SELECT TO authenticated
  USING (
    reviewer_id = auth.uid()
    OR reviewee_id = auth.uid()
    OR NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE b.teacher_id = reviews.reviewee_id
        AND b.blocked_learner_id = auth.uid()
    )
  );

CREATE POLICY "reviews_insert_participant" ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    reviewer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.sessions s
      WHERE s.id = reviews.session_id
        AND (
          s.status = 'completed'
          OR (s.status = 'removed_by_teacher' AND COALESCE(s.actual_mins, 0) > 0)
        )
        AND (
          (s.teacher_id = auth.uid() AND s.learner_id = reviews.reviewee_id)
          OR (s.learner_id = auth.uid() AND s.teacher_id = reviews.reviewee_id)
        )
    )
  );

-- messages: 1-on-1 participants only, and blocked learners/teachers cannot message each other
CREATE POLICY "messages_select_participant" ON public.messages
  FOR SELECT TO authenticated
  USING (sender_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "messages_insert_unblocked" ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE (b.teacher_id = receiver_id AND b.blocked_learner_id = sender_id)
         OR (b.teacher_id = sender_id AND b.blocked_learner_id = receiver_id)
    )
  );

CREATE POLICY "messages_update_read_receipt" ON public.messages
  FOR UPDATE TO authenticated
  USING (receiver_id = auth.uid())
  WITH CHECK (receiver_id = auth.uid());

-- push_subscriptions: user manages their own endpoints
CREATE POLICY "push_subscriptions_own" ON public.push_subscriptions
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. ATOMIC RPC FUNCTIONS (Credit Escrow, Settlement, Refunds, Blocking)
-- ----------------------------------------------------------------------------

-- 4A. Book Session with Atomic Escrow (estimated_mins / 30 credits)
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
DECLARE
  v_learner_id UUID := auth.uid();
  v_credits_needed NUMERIC(10, 2);
  v_learner_credits NUMERIC(10, 2);
  v_session public.sessions;
BEGIN
  IF v_learner_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;

  IF p_teacher_id = v_learner_id THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Cannot book a session with yourself'
      USING ERRCODE = 'P0001';
  END IF;

  IF p_estimated_mins < 10 OR p_estimated_mins > 240 THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Duration must be between 10 and 240 minutes'
      USING ERRCODE = 'P0001';
  END IF;

  -- Check permanent teacher block
  IF EXISTS (
    SELECT 1 FROM public.user_blocks
    WHERE teacher_id = p_teacher_id AND blocked_learner_id = v_learner_id
  ) THEN
    RAISE EXCEPTION 'ERR_TEACHER_BLOCKED: You are blocked from booking classes with this teacher'
      USING ERRCODE = 'P0002';
  END IF;

  v_credits_needed := ROUND((p_estimated_mins / 30.0)::numeric, 2);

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

  INSERT INTO public.sessions (
    teacher_id,
    learner_id,
    skill_name,
    scheduled_at,
    estimated_mins,
    credits_held,
    meeting_url,
    status
  ) VALUES (
    p_teacher_id,
    v_learner_id,
    p_skill_name,
    p_scheduled_at,
    p_estimated_mins,
    v_credits_needed,
    COALESCE(trim(p_meeting_url), ''),
    'pending'
  )
  RETURNING * INTO v_session;

  RETURN v_session;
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
  v_uid UUID := auth.uid();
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
  v_uid UUID := auth.uid();
  v_session public.sessions;
BEGIN
  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_uid NOT IN (v_session.teacher_id, v_session.learner_id) THEN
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

-- 4D. Complete Session & Proportionally Settle Escrow (actual_mins / 30)
CREATE OR REPLACE FUNCTION public.complete_session(
  p_session_id UUID,
  p_actual_mins INTEGER
)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_session public.sessions;
  v_transferred NUMERIC(10, 2);
  v_refund NUMERIC(10, 2);
  v_category TEXT;
BEGIN
  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_uid NOT IN (v_session.teacher_id, v_session.learner_id) THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only participants can complete the session'
      USING ERRCODE = '42501';
  END IF;

  IF v_session.status <> 'confirmed' THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only confirmed sessions can be completed'
      USING ERRCODE = 'P0001';
  END IF;

  -- Lock wallets in deterministic UUID order to prevent deadlocks
  PERFORM 1 FROM public.users
  WHERE id IN (v_session.teacher_id, v_session.learner_id)
  ORDER BY id
  FOR UPDATE;

  v_transferred := LEAST(
    v_session.credits_held,
    ROUND((GREATEST(p_actual_mins, 1) / 30.0)::numeric, 2)
  );
  v_refund := GREATEST(0.00, ROUND((v_session.credits_held - v_transferred)::numeric, 2));

  PERFORM set_config('app.allow_system_user_update', 'true', true);

  UPDATE public.users
  SET credits = ROUND((credits + v_transferred)::numeric, 2),
      updated_at = NOW()
  WHERE id = v_session.teacher_id;

  IF v_refund > 0 THEN
    UPDATE public.users
    SET credits = ROUND((credits + v_refund)::numeric, 2),
        updated_at = NOW()
    WHERE id = v_session.learner_id;
  END IF;

  UPDATE public.sessions
  SET status = 'completed',
      actual_mins = GREATEST(p_actual_mins, 1),
      credits_transferred = v_transferred,
      updated_at = NOW()
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  -- Track learning_logs for behavior-based recommendations
  SELECT COALESCE(
    (SELECT category FROM public.user_skills
     WHERE user_id = v_session.teacher_id AND skill_name = v_session.skill_name
     LIMIT 1),
    'General'
  ) INTO v_category;

  INSERT INTO public.learning_logs (learner_id, category, skill_name, completed_count, updated_at)
  VALUES (v_session.learner_id, v_category, v_session.skill_name, 1, NOW())
  ON CONFLICT (learner_id, category, skill_name)
  DO UPDATE SET
    completed_count = public.learning_logs.completed_count + 1,
    updated_at = NOW();

  RETURN v_session;
END;
$$;

-- 4E. Remove Learner from Class (Decline pending or terminate early with reason)
CREATE OR REPLACE FUNCTION public.remove_learner_from_class(
  p_session_id UUID,
  p_reason TEXT,
  p_actual_mins INTEGER DEFAULT 0
)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_session public.sessions;
  v_transferred NUMERIC(10, 2) := 0.00;
  v_refund NUMERIC(10, 2) := 0.00;
  v_effective_mins INTEGER;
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

  PERFORM 1 FROM public.users
  WHERE id IN (v_session.teacher_id, v_session.learner_id)
  ORDER BY id
  FOR UPDATE;

  v_effective_mins := CASE
    WHEN v_session.status = 'pending' THEN 0
    ELSE GREATEST(COALESCE(p_actual_mins, 0), 0)
  END;

  IF v_effective_mins > 0 THEN
    v_transferred := LEAST(
      v_session.credits_held,
      ROUND((v_effective_mins / 30.0)::numeric, 2)
    );
  END IF;

  v_refund := GREATEST(0.00, ROUND((v_session.credits_held - v_transferred)::numeric, 2));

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
    WHERE id = v_session.learner_id;
  END IF;

  UPDATE public.sessions
  SET status = 'removed_by_teacher',
      actual_mins = v_effective_mins,
      credits_transferred = v_transferred,
      termination_reason = trim(p_reason),
      updated_at = NOW()
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  IF v_effective_mins > 0 THEN
    SELECT COALESCE(
      (SELECT category FROM public.user_skills
       WHERE user_id = v_session.teacher_id AND skill_name = v_session.skill_name
       LIMIT 1),
      'General'
    ) INTO v_category;

    INSERT INTO public.learning_logs (learner_id, category, skill_name, completed_count, updated_at)
    VALUES (v_session.learner_id, v_category, v_session.skill_name, 1, NOW())
    ON CONFLICT (learner_id, category, skill_name)
    DO UPDATE SET
      completed_count = public.learning_logs.completed_count + 1,
      updated_at = NOW();
  END IF;

  RETURN v_session;
END;
$$;

-- 4F. Cancel Session by Learner (Full Escrow Refund)
CREATE OR REPLACE FUNCTION public.cancel_session_by_learner(p_session_id UUID)
RETURNS public.sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_session public.sessions;
BEGIN
  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Session not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_session.learner_id <> v_uid THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only the learner can cancel this booking'
      USING ERRCODE = '42501';
  END IF;

  IF v_session.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Only upcoming sessions can be cancelled'
      USING ERRCODE = 'P0001';
  END IF;

  IF v_session.started_at IS NOT NULL THEN
    RAISE EXCEPTION 'ERR_SESSION_STATE: Cannot cancel a class already in progress'
      USING ERRCODE = 'P0001';
  END IF;

  PERFORM set_config('app.allow_system_user_update', 'true', true);

  UPDATE public.users
  SET credits = ROUND((credits + v_session.credits_held)::numeric, 2),
      updated_at = NOW()
  WHERE id = v_session.learner_id;

  UPDATE public.sessions
  SET status = 'cancelled',
      credits_transferred = 0.00,
      termination_reason = 'Cancelled by learner',
      updated_at = NOW()
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  RETURN v_session;
END;
$$;

-- 4G. Permanent Block + Auto-Cancel Pending/Confirmed Sessions with Full Refund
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
  v_teacher_id UUID := auth.uid();
  v_block public.user_blocks;
  v_pending RECORD;
  v_total_refund NUMERIC(10, 2) := 0.00;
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

  -- Cancel all pending/confirmed sessions between this teacher and learner with full refund
  FOR v_pending IN
    SELECT id, credits_held
    FROM public.sessions
    WHERE teacher_id = v_teacher_id
      AND learner_id = p_blocked_learner_id
      AND status IN ('pending', 'confirmed')
    FOR UPDATE
  LOOP
    v_total_refund := v_total_refund + v_pending.credits_held;

    UPDATE public.sessions
    SET status = 'cancelled',
        credits_transferred = 0.00,
        termination_reason = 'Blocked by teacher: ' || trim(p_reason_category),
        updated_at = NOW()
    WHERE id = v_pending.id;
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

-- Optional pg_cron schedule (run in Supabase SQL Editor if pg_cron extension is enabled):
-- SELECT cron.schedule('prune-90-day-messages', '0 3 * * *', $$SELECT public.prune_old_messages();$$);

-- ----------------------------------------------------------------------------
-- 5. SUPABASE REALTIME PUBLICATION
-- ----------------------------------------------------------------------------
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;

GRANT EXECUTE ON FUNCTION public.book_session(UUID, TEXT, TIMESTAMPTZ, INTEGER, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_session(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_session(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_session(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_learner_from_class(UUID, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_session_by_learner(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.block_learner(UUID, UUID, TEXT, TEXT) TO authenticated;
