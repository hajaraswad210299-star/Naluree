/** One colour per course, shared by the Assignments list and the Calendar. */
export type CourseTone = { bg: string; fg: string; solid: string };

const tones: Record<string, CourseTone> = {
  'data-visualization-tableau': { bg: 'var(--color-accent-cyan-subtle)', fg: 'var(--color-accent-cyan-text)', solid: '#06b6d4' },
  'sql-for-analysts': { bg: 'var(--color-accent-violet-subtle)', fg: 'var(--color-accent-violet-text)', solid: '#8b5cf6' },
  'leadership-basics': { bg: 'var(--color-accent-lime-subtle)', fg: 'var(--color-accent-lime-text)', solid: '#a3c21a' },
  'business-writing-essentials': { bg: 'var(--color-accent-orange-subtle)', fg: 'var(--color-accent-orange-text)', solid: '#f97316' },
  'ux-research-fundamentals': { bg: 'var(--color-accent-pink-subtle)', fg: 'var(--color-accent-pink-text)', solid: '#ec4899' },
  'spanish-for-travelers': { bg: '#e6f6f1', fg: '#047857', solid: '#0f8a6a' },
};

export const toneOf = (courseId: string): CourseTone =>
  tones[courseId] ?? { bg: 'var(--accent-blue-subtle)', fg: 'var(--accent-blue-text)', solid: '#4c7df0' };
