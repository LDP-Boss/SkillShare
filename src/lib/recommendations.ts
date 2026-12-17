import type { LearningLog, MentorWithSkills } from '../types/database';

export interface NextStepRecommendation {
  triggerTopic: string;
  completedCount: number;
  suggestedSkills: string[];
  mentors: MentorWithSkills[];
}

export const SKILL_CATEGORIES = [
  'Code & Engineering',
  'Design & Product',
  'Languages',
  'Music & Audio',
  'Business & Career',
  'Data & AI',
] as const;

export const NEXT_STEP_GRAPH: Record<string, string[]> = {
  // Specific skill -> next-level sub-skills
  'React & TypeScript': ['Next.js Performance', 'Motion & UI Physics', 'Supabase RLS Architecture'],
  'JavaScript Fundamentals': ['React & TypeScript', 'Node.js APIs', 'Testing with Vitest'],
  'Python Scripting': ['FastAPI Microservices', 'Data Visualization', 'Prompt Engineering & RAG'],
  'UI/UX Design': ['Design Systems & Tokens', 'Figma Auto-Layout', 'Micro-Interactions'],
  'Figma Prototyping': ['Design Systems & Tokens', 'Accessible Color Contrast', 'Motion Handoff'],
  'Spanish Conversation': ['Business Spanish', 'Pronunciation Coaching', 'Spanish Storytelling'],
  'Japanese Basics': ['Conversational Keigo', 'Kanji Memory Systems', 'Listening Fluency'],
  'Acoustic Guitar': ['Fingerstyle Arrangement', 'Music Theory for Guitar', 'Home Recording'],
  'Music Production': ['Vocal Mixing', 'Synth Sound Design', 'Mastering Essentials'],
  'Public Speaking': ['Executive Storytelling', 'Technical Demos', 'Interview Framing'],
  // Category fallbacks
  'Code & Engineering': ['Supabase RLS Architecture', 'Motion & UI Physics', 'System Design'],
  'Design & Product': ['Design Systems & Tokens', 'Micro-Interactions', 'Product Discovery'],
  'Languages': ['Conversational Fluency', 'Pronunciation Coaching', 'Idioms & Culture'],
  'Music & Audio': ['Music Theory', 'Arrangement & Mixing', 'Ear Training'],
  'Business & Career': ['Executive Storytelling', 'Negotiation Lab', 'Portfolio Critique'],
  'Data & AI': ['Prompt Engineering & RAG', 'SQL Analytics', 'Vector Search'],
};

/**
 * Section 2.2: Behavior-Based Auto-Suggestions
 * Once a learner completes 2 or more sessions in any topic or category,
 * surface a "Recommended Next Steps" section with related sub-skills and top-rated mentors.
 */
export function buildRecommendedNextSteps(
  logs: LearningLog[],
  mentors: MentorWithSkills[],
  currentUserId: string
): NextStepRecommendation[] {
  if (!logs.length) return [];

  const categoryTotals = new Map<string, number>();
  for (const log of logs) {
    categoryTotals.set(
      log.category,
      (categoryTotals.get(log.category) || 0) + log.completed_count
    );
  }

  const recommendations: NextStepRecommendation[] = [];
  const seenTopics = new Set<string>();

  // Prioritize specific skills with >= 2 completed sessions
  for (const log of logs) {
    if (log.completed_count >= 2 && !seenTopics.has(log.skill_name)) {
      seenTopics.add(log.skill_name);
      const suggestedSkills =
        NEXT_STEP_GRAPH[log.skill_name] ||
        NEXT_STEP_GRAPH[log.category] ||
        ['Advanced Practice', 'Live Project Critique'];

      const matchingMentors = rankMentorsForSubSkills(
        mentors,
        suggestedSkills,
        log.category,
        currentUserId
      );

      recommendations.push({
        triggerTopic: log.skill_name,
        completedCount: log.completed_count,
        suggestedSkills,
        mentors: matchingMentors,
      });
    }
  }

  // Also check category aggregates >= 2 if not already covered
  for (const [category, total] of categoryTotals.entries()) {
    if (total >= 2 && !recommendations.some((r) => r.triggerTopic === category)) {
      const alreadyHasCategorySkill = logs.some(
        (l) => l.category === category && l.completed_count >= 2
      );
      if (alreadyHasCategorySkill) continue;

      const suggestedSkills =
        NEXT_STEP_GRAPH[category] || ['Intermediate Workshop', '1-on-1 Coaching'];

      const matchingMentors = rankMentorsForSubSkills(
        mentors,
        suggestedSkills,
        category,
        currentUserId
      );

      recommendations.push({
        triggerTopic: category,
        completedCount: total,
        suggestedSkills,
        mentors: matchingMentors,
      });
    }
  }

  return recommendations;
}

function rankMentorsForSubSkills(
  mentors: MentorWithSkills[],
  suggestedSkills: string[],
  category: string,
  currentUserId: string
): MentorWithSkills[] {
  const lowerTargets = suggestedSkills.map((s) => s.toLowerCase());

  return mentors
    .filter((m) => m.id !== currentUserId && m.skills.length > 0)
    .map((mentor) => {
      const exactMatch = mentor.skills.some((s) =>
        lowerTargets.some(
          (target) =>
            s.skill_name.toLowerCase().includes(target) ||
            target.includes(s.skill_name.toLowerCase())
        )
      );
      const categoryMatch = mentor.skills.some((s) => s.category === category);
      const score =
        (exactMatch ? 10 : 0) +
        (categoryMatch ? 4 : 0) +
        mentor.avg_rating +
        Math.min(mentor.review_count, 20) * 0.05;
      return { mentor, score, relevant: exactMatch || categoryMatch };
    })
    .filter((item) => item.relevant)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((item) => item.mentor);
}
