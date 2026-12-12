import type { Thread } from './courseDetail';
import { currentUser, demoNow } from './dashboard';
import { formatMonthDay, formatShortDate } from '../lib/format';

export const discussionTypes = ['Question', 'Idea', 'Resource'] as const;
export type DiscussionType = (typeof discussionTypes)[number];
type Person = { name: string; initials: string; tone: 'pink' | 'cyan' | 'orange' | 'lime'; self?: boolean; instructor?: boolean };
export type DiscussionReply = { id: string; person: Person; body: string; at: number; score: number; replyTo?: string };
export type Discussion = {
  id: string;
  courseId: string;
  title: string;
  shortTitle?: string;
  body: string;
  excerpt?: string;
  type: DiscussionType;
  person: Person;
  at: number;
  activityAt?: number;
  score: number;
  following: number;
  lesson?: number;
  lessonTitle?: string;
  pinned?: boolean;
  answeredBy?: string;
  accepted?: DiscussionReply;
  replies?: DiscussionReply[];
  historicalReplies?: number;
  hasScreenshot?: boolean;
  hideTypeTag?: boolean;
};
export type NewDiscussion = Pick<Discussion, 'id' | 'courseId' | 'title' | 'body' | 'type' | 'lesson' | 'hasScreenshot'>;
export type DiscussionState = { posts: Discussion[]; replies: Record<string, DiscussionReply[]>; votes: Record<string, boolean>; follows: Record<string, boolean>; seen: Record<string, boolean> };

const tableau = 'data-visualization-tableau';
const sql = 'sql-for-analysts';
const writing = 'business-writing-essentials';
const spanish = 'spanish-for-travelers';
const leadership = 'leadership-basics';
const ux = 'ux-research-fundamentals';
const oct = (day: number, h = 9, m = 0) => new Date(2026, 9, day, h, m).getTime();
export const you: Person = { name: currentUser.fullName, initials: 'RF', tone: 'cyan', self: true };
export const nadia: Person = { name: 'Nadia Rahman', initials: 'NR', tone: 'pink' };
export const kevin: Person = { name: 'Kevin Tan', initials: 'KT', tone: 'cyan' };
export const rina: Person = { name: 'Dr. Rina Putri', initials: 'RP', tone: 'cyan', instructor: true };
const budi: Person = { name: 'Budi Santoso', initials: 'BS', tone: 'orange', instructor: true };
const maya: Person = { name: 'Maya Lestari', initials: 'ML', tone: 'cyan', instructor: true };
const dimas: Person = { name: 'Dimas Pratama', initials: 'DP', tone: 'lime' };
const ayu: Person = { name: 'Ayu Lestari', initials: 'AL', tone: 'pink' };
const sinta: Person = { name: 'Sinta Maharani', initials: 'SM', tone: 'orange' };

export const discussionSpaces = [
  { id: tableau, label: 'Data Visualization', recent: 5, dot: 'progressDotTableau' },
  { id: spanish, label: 'Spanish for Travelers', recent: 8, dot: 'progressDotSpanish' },
  { id: writing, label: 'Business Writing', recent: 3, dot: 'progressDotWriting' },
  { id: sql, label: 'SQL for Analysts', recent: 2, dot: 'progressDotSql' },
  { id: leadership, label: 'Leadership Basics', recent: 1, dot: 'progressDotLeadership' },
  { id: ux, label: 'UX Research', recent: 0, dot: 'progressDotUx' },
] as const;

const reply = (id: string, person: Person, at: number, score: number, body: string): DiscussionReply => ({ id, person, at, score, body });
export const discussionSeed: Discussion[] = [
  { id: 'live-dashboard-questions', courseId: tableau, title: 'Live Q&A today at 15:00: post your dashboard questions here',
    body: 'Post your dashboard questions before the live Q&A. Bring a draft or describe the decision you want the dashboard to help someone make.',
    type: 'Question', person: rina, at: oct(23, 7, 30), score: 0, following: 18, historicalReplies: 14, pinned: true },
  { id: 'dual-axis-charts', courseId: tableau, title: 'Is a dual-axis chart ever okay on an executive dashboard?', shortTitle: 'Dual-axis charts',
    body: "My manager wants revenue and margin on one chart for our monthly exec dashboard. Lesson 16 says to avoid dual axes because people read the crossing lines as meaning something.\n\nIs there a safe way to do it, or should I push back? Here's the current version:",
    excerpt: 'My manager wants revenue and margin on one chart. Lesson 16 says avoid dual axes, but is there a safe way to do it?',
    type: 'Question', person: nadia, at: oct(23, 7), score: 23, following: 12, lesson: 16, lessonTitle: 'Choosing chart types', hasScreenshot: true, answeredBy: rina.name,
    accepted: reply('rina-answer', rina, oct(23, 8), 31, "Short answer: avoid it for execs. Two scales on one chart make people compare things that aren't comparable.\n\nWhat works better: two small charts stacked with the same time axis (revenue on top, margin % below), or one chart of revenue with margin shown as labels. Both are in the Lesson 17 template."),
    replies: [
      reply('kevin-stacked', kevin, oct(23, 8), 6, 'We split it into two small charts with the same x-axis. Our CFO actually liked it more.'),
      reply('rafael-template', you, oct(23, 8, 15), 4, 'The Lesson 17 template has the stacked version ready. I used it for my dashboard critique and it reads much faster.'),
      reply('nadia-thanks', nadia, oct(23, 8, 30), 2, 'Thanks both! Going with the stacked version.'),
      reply('ayu-scale', ayu, oct(23, 8, 36), 3, 'I’d label each plot directly so the same months line up and the units remain clear.'),
      reply('sinta-labels', sinta, oct(23, 8, 39), 2, 'Keep the percent sign on every margin label rather than relying on the chart title.'),
      reply('dimas-chart', dimas, oct(23, 8, 43), 1, 'The stacked layout also leaves room to annotate the month that moved both metrics.'),
      reply('kevin-color', kevin, oct(23, 8, 47), 2, 'We kept the same accent color only for the time period we wanted to call out.'),
      reply('nadia-update', nadia, oct(23, 8, 55), 1, 'The revised draft reads better now. I’ll share the two-panel version at the review.'),
    ] },
  { id: 'cte-vs-subquery', courseId: sql, title: 'CTE vs subquery for practice set 2, question 4?',
    body: 'Both give the same result. Is one of them preferred for readability or speed?',
    type: 'Question', person: you, at: oct(22, 11), score: 11, following: 6, lesson: 12, historicalReplies: 5, answeredBy: maya.name,
    accepted: reply('maya-cte', maya, oct(22, 15), 8, 'Use a CTE when naming an intermediate result makes the query easier to read. For performance, compare the query plans in your database.') },
  { id: 'memo-openings', courseId: writing, title: 'Share your before/after memo openings',
    body: "Post the first two lines of your memo before and after the rewrite. I’ll pick a few to discuss next week.",
    type: 'Idea', person: budi, at: oct(21, 17), activityAt: oct(22, 10), score: 18, following: 9, historicalReplies: 23 },
  { id: 'airport-phrases', courseId: spanish, title: 'Phrases that saved you at the airport',
    body: 'Mine was “¿Dónde está la puerta de embarque?”. What’s yours?',
    type: 'Idea', person: kevin, at: oct(20, 10), activityAt: oct(22, 9), score: 42, following: 11, historicalReplies: 31, hideTypeTag: true },
  { id: 'reflection-essay', courseId: leadership, title: 'Reflection essay: how personal should it get?',
    body: 'Is it okay to write about a mistake I made as a team lead, or should it stay general?',
    type: 'Question', person: dimas, at: oct(19, 9), activityAt: oct(22, 8), score: 3, following: 4, historicalReplies: 4 },
  { id: 'shorter-memo', courseId: writing, title: "My memo went from 410 to 240 words. Here's what I cut",
    body: 'Passive phrases, the background paragraph nobody reads, and three “in order to”s. Happy to compare notes.',
    type: 'Idea', person: you, at: oct(21, 14), score: 7, following: 4, historicalReplies: 5 },
  { id: 'recruiting-tip', courseId: ux, title: 'Recruiting tip: the seller forum got me 6 interviews in 2 days',
    body: 'A short post with a clear time slot worked better than a long survey link. Template inside.\n\nExample: “Do you sell on the marketplace? I’m looking for a 20-minute chat on Thursday about listing your first product. Reply with a time that works.”',
    excerpt: 'A short post with a clear time slot worked better than a long survey link. Template inside.',
    type: 'Resource', person: you, at: oct(9), score: 15, following: 6, historicalReplies: 8 },
  { id: 'stacked-area-charts', courseId: tableau, title: 'When does a 100% stacked area chart work?',
    body: 'I’m comparing revenue mix across months. Does normalizing each month hide changes in overall revenue?',
    type: 'Question', person: ayu, at: oct(16), score: 9, following: 5, historicalReplies: 7 },
  { id: 'dashboard-kpis', courseId: tableau, title: 'KPI cards: how many is too many?',
    body: 'Which metrics should get a card on the main dashboard, and which can stay in the detail view?',
    type: 'Question', person: sinta, at: oct(13), score: 12, following: 8, historicalReplies: 12 },
];
export const defaultDiscussionVotes: Record<string, boolean> = { 'dual-axis-charts': true };
export const defaultDiscussionFollows: Record<string, boolean> = { 'cte-vs-subquery': true };

export const allDiscussions = (state: DiscussionState) => [...state.posts, ...discussionSeed];
export const discussionScore = (state: DiscussionState, id: string, base: number) => base + Number(state.votes[id] ?? defaultDiscussionVotes[id] ?? false);
export const isFollowing = (state: DiscussionState, id: string) => state.follows[id] ?? defaultDiscussionFollows[id] ?? false;
export const discussionReplies = (state: DiscussionState, thread: Discussion) => [...(thread.replies ?? []), ...(state.replies[thread.id] ?? [])];
export const discussionReplyCount = (state: DiscussionState, thread: Discussion) => discussionReplies(state, thread).length + (thread.historicalReplies ?? 0) + Number(Boolean(thread.accepted));
export const replyLabel = (count: number) => count === 1 ? '1 reply' : `${count} replies`;
export const discussionPath = (id: string) => `/discussions/${encodeURIComponent(id)}`;

export function asCourseThread(state: DiscussionState, item: Discussion): Thread {
  return { ...item, author: item.person.name, initials: item.person.initials, replies: discussionReplyCount(state, item), postedAt: new Date(item.at), resolved: Boolean(item.answeredBy) };
}

export function discussionTime(at: number, precise = false) {
  const then = new Date(at);
  const elapsed = Math.floor((demoNow.getTime() - at) / 60_000);
  if (elapsed < 1) return 'just now';
  if (then.toDateString() === demoNow.toDateString()) {
    if (precise) return 'today ' + then.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return elapsed >= 60 ? `${Math.floor(elapsed / 60)}h ago` : `${elapsed}m ago`;
  }
  if (elapsed < 6 * 1440) return precise ? formatShortDate(then) : then.toLocaleDateString('en-US', { weekday: 'short' });
  return formatMonthDay(then);
}

