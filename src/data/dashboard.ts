import { images } from '../lib/assets';
import { tableauLessons } from './courseDetail';

/** Mock data for the student dashboard. Shapes are what an API would return. */

export const currentUser = {
  firstName: 'Rafael',
  fullName: 'Rafael Franco',
  email: 'rafaelfranco@naluree.com',
  avatar: images.avatarRafael,
};

/** The demo is pinned to the moment the design shows, so every relative label stays consistent. */
export const demoNow = new Date(2026, 9, 23, 9, 0);

export const continueLearning = {
  courseId: 'data-visualization-tableau',
  title: 'Data Visualization with Tableau',
  instructor: 'Dr. Rina Putri',
  currentLesson: 18,
  totalLessons: 24,
  nextLessonTitle: 'Building a dashboard layout',
  nextLessonMinutes: 12,
  timeLeft: '1h 35m left',
  progress: 75,
  media: images.continueMedia,
  streakDays: 4,
  dailyTargetMinutes: 20,
  todayMinutes: 15,
};

/** Same lessons the course home lists, so the dashboard outline never disagrees with it. */
export const courseOutline: { title: string; minutes: number }[] = tableauLessons.map(({ title, minutes }) => ({ title, minutes }));

export type TodayItemKind = 'live' | 'assignment-soon' | 'assignment';

export const todayItems: {
  id: string;
  title: string;
  meta: string;
  timing: string;
  kind: TodayItemKind;
  href: string;
}[] = [
  {
    id: 'live-qa',
    title: 'Live Q&A: Dashboard design',
    meta: '15:00 – 16:00 · Data Visualization',
    timing: 'In 6h',
    kind: 'live',
    href: '/calendar',
  },
  {
    id: 'sql-practice-2',
    title: 'SQL practice set 2',
    meta: 'Assignment · SQL for Analysts',
    timing: 'Due tomorrow',
    kind: 'assignment-soon',
    href: '/assignments',
  },
  {
    id: 'reflection-essay',
    title: 'Reflection essay',
    meta: 'Assignment · Leadership Basics',
    timing: 'Due Mon',
    kind: 'assignment',
    href: '/assignments',
  },
];

export const upcomingSummary = 'Next 7 days: 3 assignments, 1 live session';

export type WeekDay = {
  day: string;
  minutes: number | null; // null = day has not happened yet
  color: string;
  isToday?: boolean;
};

export const thisWeek = {
  deltaLabel: '12% vs last week',
  dailyTargetMinutes: 20,
  days: [
    { day: 'Mon', minutes: 45, color: 'var(--color-chart-1)' },
    { day: 'Tue', minutes: 50, color: 'var(--color-chart-2)' },
    { day: 'Wed', minutes: 40, color: 'var(--color-chart-3)' },
    { day: 'Thu', minutes: 50, color: 'var(--color-chart-4)' },
    { day: 'Fri', minutes: 15, color: 'var(--color-chart-1)', isToday: true },
    { day: 'Sat', minutes: null, color: 'var(--color-chart-1)' },
    { day: 'Sun', minutes: null, color: 'var(--color-chart-1)' },
  ] as WeekDay[],
};

export const myCourses = {
  enrolled: 6,
  saved: 3,
  rows: [
    { key: 'in-progress', label: 'In progress', count: 5 },
    { key: 'completed', label: 'Completed', count: 1 },
    { key: 'saved', label: 'Saved for later', count: 3 },
  ] as const,
};

export type QuizTone = 'lime' | 'blue';

export const quizResults = {
  average: 88,
  deltaLabel: '4 pts',
  items: [
    { id: 'sql-basics', title: 'SQL basics quiz', meta: 'SQL for Analysts · Oct 21', score: 92, tone: 'lime' as QuizTone },
    { id: 'chart-types', title: 'Chart types check', meta: 'Data Visualization · Oct 22', score: 85, tone: 'blue' as QuizTone },
    { id: 'leadership-styles', title: 'Leadership styles quiz', meta: 'Leadership Basics · Oct 16', score: 86, tone: 'blue' as QuizTone },
  ],
};

export type RecommendedCourse = {
  id: string;
  title: string;
  reason: string;
  category: string;
  rating: number;
  cover: string;
  price: number | null; // null = free
};

export const recommended: RecommendedCourse[] = [
  {
    id: 'storytelling-with-data',
    title: 'Storytelling with Data',
    reason: 'Pairs with Data Visualization',
    category: 'Data',
    rating: 4.8,
    cover: images.recStorytelling,
    price: null,
  },
  {
    id: 'advanced-sql-queries',
    title: 'Advanced SQL Queries',
    reason: 'Next step after SQL for Analysts',
    category: 'Engineering',
    rating: 4.7,
    cover: images.recAdvancedSql,
    price: 199000,
  },
  {
    id: 'python-for-data-analysis',
    title: 'Python for Data Analysis',
    reason: 'Often taken with Data Visualization',
    category: 'Engineering',
    rating: 4.8,
    cover: images.recPython,
    price: 249000,
  },
];

export const notifications = [
  { id: 'n1', type: 'grade', title: 'Quiz graded: Chart types check', meta: 'You scored 85% · 2h ago' },
  { id: 'n2', type: 'live', title: 'Live Q&A starts at 15:00', meta: 'Dashboard design · Today' },
  { id: 'n3', type: 'reply', title: 'New reply in “Choosing chart colors”', meta: 'Discussions · Yesterday' },
] as const;
