import type {
  ChatMessage,
  LearningLog,
  MentorWithSkills,
  ReviewRecord,
  SessionRecord,
  UserBlock,
  UserProfile,
} from '../types/database';

export const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';

export const DEMO_CURRENT_USER: UserProfile = {
  id: DEMO_USER_ID,
  name: 'Alex Rivera',
  avatar_url: null,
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
    avatar_url: null,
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
    avatar_url: null,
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
    avatar_url: null,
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
    avatar_url: null,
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
    avatar_url: null,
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
    credits_held: 1.5,
    credits_transferred: 0,
    meeting_url: 'https://meet.jit.si/SkillShare-MotionPhysics-01',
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
    meeting_url: 'https://meet.google.com/new',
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
    credits_transferred: 1.33,
    meeting_url: 'https://meet.jit.si/SkillShare-DesignTokens',
    status: 'completed',
    termination_reason: null,
    started_at: yesterday,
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
