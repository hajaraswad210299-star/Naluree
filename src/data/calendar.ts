import { images } from '../lib/assets';

/** Live sessions on the calendar. Assignment and quiz events come from their own data. */
export type LiveSession = {
  id: string;
  courseId: string;
  title: string;
  host: string;
  start: number;
  end: number;
  /** How long before the start the Join button opens. */
  joinOpensMin: number;
  cover: string;
  href: string;
};

const at = (m: number, d: number, h = 0, min = 0) => new Date(2026, m - 1, d, h, min).getTime();

export const liveSessions: LiveSession[] = [
  {
    id: 'live-qa-dashboard-design',
    courseId: 'data-visualization-tableau',
    title: 'Live Q&A: Dashboard design',
    host: 'Dr. Rina Putri',
    start: at(10, 23, 15, 0),
    end: at(10, 23, 16, 0),
    joinOpensMin: 10,
    cover: images.continueMedia,
    href: '/courses/data-visualization-tableau',
  },
  {
    id: 'live-office-hours-sql',
    courseId: 'sql-for-analysts',
    title: 'Office hours: window functions',
    host: 'Maya Lestari',
    start: at(11, 3, 16, 0),
    end: at(11, 3, 17, 0),
    joinOpensMin: 10,
    cover: images.courseSql,
    href: '/courses/sql-for-analysts',
  },
];

/** Short labels for the month grid, where a chip is about 90px wide. */
export const calendarLabels: Record<string, { short: string; due?: string }> = {
  'dashboard-critique': { short: 'Critique' },
  'final-dashboard-project': { short: 'Final project' },
  'memo-rewrite': { short: 'Memo' },
  'research-plan': { short: 'Plan' },
  'sql-practice-2': { short: 'SQL set 2', due: 'SQL set 2' },
  'leadership-reflection': { short: 'Essay' },
};

/** Minutes studied today, for the daily goal bar. */
export const todayStudy = { minutes: 15, goal: 20 };
