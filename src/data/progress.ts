import { enrolledCourses, savedCourses } from './courses';

export const weeklyGoalOptions = [180, 300, 420, 600];
export const dailyGoalOptions = [10, 15, 20, 30, 45, 60];

export const learningTimeSeed = [
  { id: 'data-visualization-tableau', week: 80, month: 230 },
  { id: 'sql-for-analysts', week: 45, month: 140 },
  { id: 'business-writing-essentials', week: 35, month: 115 },
  { id: 'ux-research-fundamentals', week: 0, month: 90 },
  { id: 'leadership-basics', week: 25, month: 50 },
  { id: 'spanish-for-travelers', week: 15, month: 40 },
];

const oct = (day: number, hours = 9, minutes = 0) => new Date(2026, 9, day, hours, minutes);

// Last study session, which can differ from when the course page was last opened.
export const lastStudiedSeed: Record<string, Date> = {
  'data-visualization-tableau': oct(23, 8, 40),
  'business-writing-essentials': oct(22, 18, 22),
  'sql-for-analysts': oct(21),
  'leadership-basics': oct(20),
  'spanish-for-travelers': oct(19),
  'ux-research-fundamentals': oct(15),
};

export const progressQuizSeed = [
  { key: 'sql-for-analysts/8', title: 'SQL basics quiz', score: 92, at: oct(21).getTime() },
  { key: 'leadership-basics/2', title: 'Leadership styles quiz', score: 86, at: oct(16).getTime() },
];

export const progressRecommendations = [
  { ...savedCourses[0], meta: 'Engineering · Beginner' },
  { ...savedCourses[1], meta: 'Business · Beginner' },
  { ...enrolledCourses[0], meta: 'Data · Dr. Rina Putri' },
];
