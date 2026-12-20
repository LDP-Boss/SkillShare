import type {
  ChatMessage,
  LearningLog,
  MentorWithSkills,
  ReviewRecord,
  SessionParticipant,
  SessionRecord,
  UserBlock,
  UserProfile,
} from '../types/database';
import { JITSI_DOMAIN } from './video';

export const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';

export const DEMO_CURRENT_USER: UserProfile = {
  id: DEMO_USER_ID,
  name: 'Alex Rivera',
  avatar_url: '/avatars/avatar-1.svg',
  bio: 'Full-stack builder teaching practical TypeScript & clean UI architecture.',
  credits: 5.0,
  avg_rating: 4.8,
  review_count: 6,
  is_flagged: false,
};

export const DEMO_MENTORS: MentorWithSkills[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    name: 'Maya Lin',
    avatar_url: '/avatars/avatar-3.svg',
    bio: 'Staff Frontend Architect focusing on high-FPS motion systems, design tokens, and Supabase security.',
    credits: 12.5,
    avg_rating: 4.9,
    review_count: 18,
    skills: [
      {
        id: 'sk-1',
        user_id: '00000000-0000-4000-8000-000000000101',
        skill_name: 'Motion & UI Physics',
        category: 'Code & Engineering',
        experience_level: 'Expert',
      },
      {
        id: 'sk-2',
        user_id: '00000000-0000-4000-8000-000000000101',
        skill_name: 'Supabase RLS Architecture',
        category: 'Code & Engineering',
        experience_level: 'Advanced',
      },
    ],
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    name: 'Julian Vance',
    avatar_url: '/avatars/avatar-2.svg',
    bio: 'Product designer & accessibility advocate. Happy to review Figma systems or run live micro-interaction critiques.',
    credits: 8.0,
    avg_rating: 4.7,
    review_count: 11,
    skills: [
      {
        id: 'sk-3',
        user_id: '00000000-0000-4000-8000-000000000102',
        skill_name: 'Design Systems & Tokens',
        category: 'Design & Product',
        experience_level: 'Expert',
      },
      {
        id: 'sk-4',
        user_id: '00000000-0000-4000-8000-000000000102',
        skill_name: 'Micro-Interactions',
        category: 'Design & Product',
        experience_level: 'Advanced',
      },
    ],
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    name: 'Sofia Morales',
    avatar_url: '/avatars/avatar-5.svg',
    bio: 'Bilingual communications coach helping engineers speak natural Spanish in product meetings.',
    credits: 9.5,
    avg_rating: 4.95,
    review_count: 24,
    skills: [
      {
        id: 'sk-5',
        user_id: '00000000-0000-4000-8000-000000000103',
        skill_name: 'Spanish Conversation',
        category: 'Languages',
        experience_level: 'Expert',
      },
      {
        id: 'sk-6',
        user_id: '00000000-0000-4000-8000-000000000103',
        skill_name: 'Business Spanish',
        category: 'Languages',
        experience_level: 'Expert',
      },
    ],
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    name: 'Kenji Takahashi',
    avatar_url: '/avatars/avatar-6.svg',
    bio: 'Sound designer and acoustic guitarist teaching home studio workflows with zero-cost DAW plugins.',
    credits: 6.5,
    avg_rating: 4.6,
    review_count: 9,
    skills: [
      {
        id: 'sk-7',
        user_id: '00000000-0000-4000-8000-000000000104',
        skill_name: 'Acoustic Guitar',
        category: 'Music & Audio',
        experience_level: 'Advanced',
      },
      {
        id: 'sk-8',
        user_id: '00000000-0000-4000-8000-000000000104',
        skill_name: 'Home Recording',
        category: 'Music & Audio',
        experience_level: 'Intermediate',
      },
    ],
  },
  {
    id: '00000000-0000-4000-8000-000000000105',
    name: 'Priya Nair',
    avatar_url: '/avatars/avatar-7.svg',
    bio: 'AI systems engineer specializing in evaluation pipelines, SQL analytics, and lightweight RAG.',
    credits: 14.0,
    avg_rating: 4.85,
    review_count: 15,
    skills: [
      {
        id: 'sk-9',
        user_id: '00000000-0000-4000-8000-000000000105',
        skill_name: 'Prompt Engineering & RAG',
        category: 'Data & AI',
        experience_level: 'Expert',
      },
      {
        id: 'sk-10',
        user_id: '00000000-0000-4000-8000-000000000105',
        skill_name: 'SQL Analytics',
        category: 'Data & AI',
        experience_level: 'Advanced',
      },
    ],
  },
];

export const DEMO_MY_SKILLS = [
  {
    id: 'my-sk-1',
    user_id: DEMO_USER_ID,
    skill_name: 'React & TypeScript',
    category: 'Code & Engineering',
    experience_level: 'Advanced' as const,
  },
];

// 2 completed sessions in "React & TypeScript" so Recommended Next Steps activates immediately
export const DEMO_LEARNING_LOGS: LearningLog[] = [
  {
    id: 'log-1',
    learner_id: DEMO_USER_ID,
    category: 'Code & Engineering',
    skill_name: 'React & TypeScript',
    completed_count: 2,
  },
];

const inOneHour = new Date(Date.now() + 60 * 60 * 1000).toISOString();
const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

export const DEMO_SESSIONS: SessionRecord[] = [
  {
    id: 'sess-demo-1',
    teacher_id: '00000000-0000-4000-8000-000000000101',
    learner_id: DEMO_USER_ID,
    skill_name: 'Motion & UI Physics',
    scheduled_at: inOneHour,
    estimated_mins: 45,
    actual_mins: null,
    credits_held: 3.0,
    credits_transferred: 0,
    base_credits_earned: 0,
    bonus_credits_earned: 0,
    max_learners: 5,
    meeting_url: `${JITSI_DOMAIN}/skillshare-motion01-k8m2p4q9`,
    status: 'confirmed',
    termination_reason: null,
    started_at: null,
  },
  {
    id: 'sess-demo-2',
    teacher_id: DEMO_USER_ID,
    learner_id: '00000000-0000-4000-8000-000000000104',
    skill_name: 'React & TypeScript',
    scheduled_at: tomorrow,
    estimated_mins: 30,
    actual_mins: null,
    credits_held: 1.0,
    credits_transferred: 0,
    base_credits_earned: 0,
    bonus_credits_earned: 0,
    max_learners: 5,
    meeting_url: `${JITSI_DOMAIN}/skillshare-reactts02-n4r7w3z1`,
    status: 'pending',
    termination_reason: null,
    started_at: null,
  },
  {
    id: 'sess-demo-3',
    teacher_id: '00000000-0000-4000-8000-000000000102',
    learner_id: DEMO_USER_ID,
    skill_name: 'Design Systems & Tokens',
    scheduled_at: yesterday,
    estimated_mins: 60,
    actual_mins: 40,
    credits_held: 2.0,
    credits_transferred: 2.66,
    base_credits_earned: 1.33,
    bonus_credits_earned: 1.33,
    max_learners: 5,
    meeting_url: `${JITSI_DOMAIN}/skillshare-designtok-x5t9c2v8`,
    status: 'completed',
    termination_reason: null,
    started_at: yesterday,
  },
  {
    id: 'sess-demo-4',
    teacher_id: '00000000-0000-4000-8000-000000000105',
    learner_id: '00000000-0000-4000-8000-000000000103',
    skill_name: 'Prompt Engineering & RAG',
    scheduled_at: tomorrow,
    estimated_mins: 45,
    actual_mins: null,
    credits_held: 3.0,
    credits_transferred: 0,
    base_credits_earned: 0,
    bonus_credits_earned: 0,
    max_learners: 5,
    meeting_url: `${JITSI_DOMAIN}/skillshare-raggroup4-p2m8d6y4`,
    status: 'confirmed',
    termination_reason: null,
    started_at: null,
  },
];

export const DEMO_PARTICIPANTS: SessionParticipant[] = [
  {
    id: 'part-1',
    session_id: 'sess-demo-1',
    learner_id: DEMO_USER_ID,
    credits_held: 1.5,
    credits_transferred: 0,
    status: 'joined',
    termination_reason: null,
    joined_at: yesterday,
  },
  {
    id: 'part-2',
    session_id: 'sess-demo-1',
    learner_id: '00000000-0000-4000-8000-000000000102',
    credits_held: 1.5,
    credits_transferred: 0,
    status: 'joined',
    termination_reason: null,
    joined_at: yesterday,
  },
  {
    id: 'part-3',
    session_id: 'sess-demo-2',
    learner_id: '00000000-0000-4000-8000-000000000104',
    credits_held: 1.0,
    credits_transferred: 0,
    status: 'joined',
    termination_reason: null,
    joined_at: yesterday,
  },
  {
    id: 'part-4',
    session_id: 'sess-demo-3',
    learner_id: DEMO_USER_ID,
    credits_held: 2.0,
    credits_transferred: 1.33,
    status: 'completed',
    termination_reason: null,
    joined_at: yesterday,
  },
  {
    id: 'part-5',
    session_id: 'sess-demo-4',
    learner_id: '00000000-0000-4000-8000-000000000103',
    credits_held: 1.5,
    credits_transferred: 0,
    status: 'joined',
    termination_reason: null,
    joined_at: yesterday,
  },
  {
    id: 'part-6',
    session_id: 'sess-demo-4',
    learner_id: '00000000-0000-4000-8000-000000000104',
    credits_held: 1.5,
    credits_transferred: 0,
    status: 'joined',
    termination_reason: null,
    joined_at: yesterday,
  },
];

export const DEMO_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    session_id: 'sess-demo-1',
    sender_id: '00000000-0000-4000-8000-000000000101',
    receiver_id: DEMO_USER_ID,
    content:
      'Hey Alex! Looking forward to our Motion & UI Physics session. Bring any component you want to optimize for 60fps.',
    read_at: null,
    created_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: 'msg-2',
    session_id: 'sess-demo-1',
    sender_id: DEMO_USER_ID,
    receiver_id: '00000000-0000-4000-8000-000000000101',
    content:
      'Awesome! I have a spring drawer and a rolling credit counter ready to review.',
    read_at: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    created_at: new Date(Date.now() - 36 * 60 * 1000).toISOString(),
  },
  {
    id: 'msg-grp-1',
    session_id: 'sess-demo-1',
    sender_id: '00000000-0000-4000-8000-000000000101',
    receiver_id: null,
    content:
      'Welcome to the Motion & UI Physics live room! Feel free to drop your questions here anytime.',
    read_at: null,
    created_at: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'msg-grp-2',
    session_id: 'sess-demo-1',
    sender_id: '00000000-0000-4000-8000-000000000102',
    receiver_id: null,
    content: 'Excited for the spring physics breakdown!',
    read_at: null,
    created_at: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
  },
];

export const DEMO_REVIEWS: ReviewRecord[] = [
  {
    id: 'rev-1',
    session_id: 'sess-demo-3',
    reviewer_id: '00000000-0000-4000-8000-000000000102',
    reviewee_id: DEMO_USER_ID,
    rating: 5,
    tags: ['Clear & Structured', 'Hands-On Examples'],
    comment: 'Super engaged learner and great architecture questions!',
    created_at: yesterday,
    reviewer_name: 'Julian Vance',
  },
];

export const DEMO_BLOCKS: UserBlock[] = [];
