export type ExperienceLevel =
  | 'Beginner-Friendly'
  | 'Intermediate'
  | 'Advanced'
  | 'Expert';

export type SessionStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'removed_by_teacher'
  | 'cancelled';

export type ParticipantStatus =
  | 'joined'
  | 'completed'
  | 'removed_by_teacher'
  | 'cancelled';

export type NavTab = 'discover' | 'schedule' | 'messages' | 'profile';

export interface UserProfile {
  id: string;
  name: string;
  avatar_url: string | null;
  bio: string;
  credits: number;
  avg_rating: number;
  review_count: number;
  is_flagged?: boolean;
  created_at?: string;
}

export interface UserSkill {
  id: string;
  user_id: string;
  skill_name: string;
  category: string;
  experience_level: ExperienceLevel;
}

export interface MentorWithSkills extends UserProfile {
  skills: UserSkill[];
}

export interface SessionParticipant {
  id: string;
  session_id: string;
  learner_id: string;
  credits_held: number;
  credits_transferred: number;
  status: ParticipantStatus;
  termination_reason: string | null;
  joined_at: string;
}

export interface SessionRecord {
  id: string;
  teacher_id: string;
  learner_id: string;
  skill_name: string;
  scheduled_at: string;
  estimated_mins: number;
  actual_mins: number | null;
  credits_held: number;
  credits_transferred: number;
  base_credits_earned: number;
  bonus_credits_earned: number;
  max_learners: number;
  meeting_url: string;
  status: SessionStatus;
  termination_reason: string | null;
  started_at: string | null;
  created_at?: string;
}

export interface UserBlock {
  id: string;
  teacher_id: string;
  blocked_learner_id: string;
  session_id: string | null;
  reason_category: string;
  reason_details: string;
  created_at: string;
}

export interface LearningLog {
  id: string;
  learner_id: string;
  category: string;
  skill_name: string;
  completed_count: number;
}

export interface ReviewRecord {
  id: string;
  session_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  tags: string[];
  comment: string;
  created_at: string;
  reviewer_name?: string;
  reviewer_avatar?: string | null;
}

export interface ChatMessage {
  id: string;
  session_id: string | null;
  sender_id: string;
  receiver_id: string | null;
  content: string;
  read_at: string | null;
  created_at: string;
}

export interface PushSubscriptionRecord {
  id: string;
  user_id: string;
  endpoint: string;
  keys_json: {
    p256dh: string;
    auth: string;
  };
}
