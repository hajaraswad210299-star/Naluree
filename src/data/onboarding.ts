import type { IconName } from '../lib/assets';
import { catalogCategories, categoryName } from './catalog';
import type { CourseCategory } from './courses';

/** Account setup after sign-up. The kit shows 5 steps; Profile and Interests are built. */
export const setupSteps = 5;

export type LearnerRole = 'student' | 'professional' | 'switcher';

export const learnerRoles: { id: LearnerRole; title: string; detail: string; icon: IconName }[] = [
  { id: 'student', title: 'Student', detail: 'In school or university', icon: 'onbRoleStudent' },
  { id: 'professional', title: 'Working professional', detail: 'Growing in my current role', icon: 'onbRoleBriefcase' },
  { id: 'switcher', title: 'Career switcher', detail: 'Moving into a new field', icon: 'onbRoleCompass' },
];

/** Published courses per category in the full library (the catalog page shows a sample). */
export const libraryCourseCounts: Record<CourseCategory, number> = {
  Engineering: 32, Data: 28, Design: 21, Business: 19, Marketing: 16, Languages: 12,
};

const categoryLook: Record<CourseCategory, { icon: IconName; chip: string }> = {
  Engineering: { icon: 'onbCatEngineering', chip: 'var(--color-accent-violet-subtle)' },
  Data: { icon: 'onbCatData', chip: 'var(--color-accent-cyan-subtle)' },
  Design: { icon: 'onbCatDesign', chip: 'var(--color-accent-pink-subtle)' },
  Business: { icon: 'onbCatBusiness', chip: 'var(--color-accent-orange-subtle)' },
  Marketing: { icon: 'onbCatMarketing', chip: 'var(--color-accent-lime-subtle)' },
  Languages: { icon: 'onbCatLanguage', chip: 'var(--accent-teal-subtle)' },
};

export const interestOptions = catalogCategories.map((id) => ({
  id,
  name: categoryName(id),
  courses: libraryCourseCounts[id],
  ...categoryLook[id],
}));

export type OnboardingState = {
  role: LearnerRole;
  interests: CourseCategory[];
  /** Set when Interests → Continue finishes setup steps 1–2; the dashboard then shows Getting started. */
  completedAt?: number;
  /** The Getting started tour was finished or skipped. */
  tourDoneAt?: number;
  /** Setup step 4, ticked from the checklist (it opens the calendar). */
  liveJoinedAt?: number;
};

export const defaultOnboarding: OnboardingState = { role: 'switcher', interests: ['Data', 'Design'] };

/** "Data and Design", "Data, Design and Business". */
export const listNames = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

export const onboardingQuotes = {
  profile: '“Naming my goal on day one kept me going. Five weeks later I had my first certificate.”',
  interests: '“I started with Data and Design. The recommendations were spot on, so I never felt lost.”',
};

/** Getting started dashboard (setup steps 3–5). */
export const setupChecklistTitles = [
  'Complete your profile',
  'Choose your interests',
  'Enroll in your first course',
  'Join a live session',
  'Set a weekly learning goal',
] as const;

export const firstLessonMinutes = 5;

/** Rough minutes each setup step takes; steps 3–5 add up to the design's "About 5 minutes to finish". */
export const setupStepMinutes = [1, 1, 3, 1, 1];

/** Interest chips, match-bar segments and category tiles on Getting started. */
export const startCategoryLook: Record<CourseCategory, { chipIcon: IconName; tileIcon: IconName; bg: string; fg: string; bar: string }> = {
  Engineering: { chipIcon: 'gsTileEngineering', tileIcon: 'gsTileEngineering', bg: 'var(--color-brand-primary-subtle)', fg: 'var(--color-text-link)', bar: 'var(--color-chart-2)' },
  Data: { chipIcon: 'gsDatabase', tileIcon: 'gsTileData', bg: 'var(--color-accent-cyan-subtle)', fg: 'var(--color-accent-cyan-text)', bar: 'var(--color-chart-1)' },
  Design: { chipIcon: 'gsPalette', tileIcon: 'gsTileDesign', bg: 'var(--color-accent-pink-subtle)', fg: 'var(--color-accent-pink-text)', bar: 'var(--color-chart-5)' },
  Marketing: { chipIcon: 'gsTileMarketing', tileIcon: 'gsTileMarketing', bg: 'var(--color-accent-lime-subtle)', fg: 'var(--color-accent-lime-text)', bar: 'var(--color-chart-4)' },
  Business: { chipIcon: 'gsTileBusiness', tileIcon: 'gsTileBusiness', bg: 'var(--color-accent-orange-subtle)', fg: 'var(--color-accent-orange-text)', bar: 'var(--color-chart-3)' },
  Languages: { chipIcon: 'gsTileLanguage', tileIcon: 'gsTileLanguage', bg: 'var(--color-brand-primary-subtle)', fg: 'var(--color-text-link)', bar: 'var(--color-accent-cyan-text)' },
};

/** Tile order on the design: Engineering, Data, Design, Marketing, Business, Language. */
export const startCategoryOrder: CourseCategory[] = ['Engineering', 'Data', 'Design', 'Marketing', 'Business', 'Languages'];

/** Beginner picks under "Recommended for your interests" (catalog ids). */
export const starterPicks: { id: string; reason: string }[] = [
  { id: 'data-visualization-tableau', reason: 'Matches your interest: Data' },
  { id: 'sql-for-analysts', reason: 'Beginner-friendly · no setup needed' },
  { id: 'python-for-beginners', reason: 'Most popular with new learners' },
];
