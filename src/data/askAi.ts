import type { IconName } from '../lib/assets';
import type { AssignmentDef } from './assignments';
import { demoNow } from './dashboard';

export const askAiLimit = 30;
export const askAiSeedUsage = 10;
const wibDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
export const askAiDay = () => wibDate.format(new Date());

export const tableauId = 'data-visualization-tableau';
export const sqlId = 'sql-for-analysts';
export const writingId = 'business-writing-essentials';
export const uxId = 'ux-research-fundamentals';
export const spanishId = 'spanish-for-travelers';

export const askAiCourses: Record<string, { label: string; dot: IconName }> = {
  [tableauId]: { label: 'Data Visualization', dot: 'progressDotTableau' },
  [sqlId]: { label: 'SQL for Analysts', dot: 'progressDotSql' },
  [writingId]: { label: 'Business Writing', dot: 'progressDotWriting' },
  [uxId]: { label: 'UX Research', dot: 'progressDotUx' },
  [spanishId]: { label: 'Spanish for Travelers', dot: 'progressDotSpanish' },
  'leadership-basics': { label: 'Leadership Basics', dot: 'progressDotLeadership' },
};

export type StudyLink = { label: string; to: string; icon?: IconName };
export type PracticeQuestion = { prompt: string; choices: string[]; correct: number; explanation: string };
export type StudyAction = { label: string; detail?: string; icon?: IconName; prompt?: string; discussionDraft?: string };
export type StudyAnswer = {
  intro: string;
  kind?: 'quiz' | 'graded';
  points?: string[];
  extra?: { title: string; bullets: string[] };
  sources?: StudyLink[];
  primary?: StudyLink;
  actions?: StudyAction[];
  quiz?: PracticeQuestion[];
  assignmentId?: string;
};
export type StudyExchange = {
  id: string;
  question: string;
  answer: StudyAnswer;
  attachment?: string;
  choices?: Record<number, number>;
  feedback?: 'up' | 'down';
};
export type StudyChat = { id: string; title: string; crumb?: string; courseId?: string; at: number; exchanges: StudyExchange[] };
export type AskAiState = { chats: StudyChat[]; quota?: { day: string; used: number } };

export function askAiUsed(state: AskAiState, day: string, defaultUsed: number) {
  return state.quota ? state.quota.day === day ? state.quota.used : 0 : defaultUsed;
}

export const aiSuggestions = {
  summary: "Summarize lesson 19 before today's 15:00 Q&A",
  quiz: 'Quiz me on chart types',
  critique: 'Plan my Dashboard critique',
  cte: 'Explain CTEs for practice set 2',
  recommend: 'What should I learn first?',
  compare: 'Compare Data and Design courses',
  certificates: 'How do certificates work?',
  weekly: 'Plan 5 hours of learning a week',
};

export const lessonLink = (courseId: string, lesson: number, title: string): StudyLink => ({
  label: `Lesson ${lesson} · ${title}`, to: `/courses/${courseId}/lessons/${lesson}`, icon: 'askSource',
});
export const assignmentLink = (assignment: AssignmentDef): StudyLink => ({
  label: 'Open assignment', to: `/assignments/${assignment.id}`, icon: 'askAssignment',
});

export const qaQuestions = [
  'How many KPIs can an exec dashboard hold before it feels crowded?',
  'When should a filter apply to every sheet instead of just one?',
];

export const dashboardSummary: StudyAnswer = {
  intro: 'Lesson 19, Building a dashboard layout (12 min), comes down to three ideas:',
  points: [
    'Start from the question. The one KPI that answers it goes top-left and biggest.',
    'Group the other charts by the question they answer, not by chart type.',
    'Keep filters in one place, top or left, and make them work the same on every sheet.',
  ],
  extra: { title: 'Questions you could bring to the Q&A', bullets: qaQuestions },
  sources: [lessonLink(tableauId, 19, 'Building a dashboard layout'), lessonLink(tableauId, 18, 'Interactivity')],
  primary: { ...lessonLink(tableauId, 19, 'Building a dashboard layout'), label: 'Open lesson 19', icon: 'msgCourse' },
  actions: [
    { label: 'Quiz me on this', prompt: 'Quiz me on this' },
    { label: 'Make it shorter', prompt: 'Make it shorter' },
    { label: 'Post my questions in the Q&A thread', discussionDraft: qaQuestions.join('\n') },
  ],
};

export const chartPractice: PracticeQuestion[] = [
  {
    prompt: "You want to show how one category's share changes over 5 years. Which chart fits best?",
    choices: ['Pie chart for each year', '100% stacked area chart'],
    correct: 1,
    explanation: 'One baseline makes the trend easy to follow.',
  },
  {
    prompt: 'An exec dashboard has 8 KPIs. What should be the largest element?',
    choices: ['All KPIs at equal size', 'The one KPI that answers the main question'],
    correct: 1,
    explanation: 'Equal sizes give no reading order. Make the focal KPI biggest and group the rest.',
  },
  {
    prompt: 'Which chart compares 12 months of revenue for 2 regions most clearly?',
    choices: ['Two lines on one chart', 'Dual-axis chart', 'Stacked pie chart'],
    correct: 0,
    explanation: 'Two lines on the same scale make it easy to compare trends and values by month.',
  },
];

export const cteAnswer: StudyAnswer = {
  intro: 'A common table expression (CTE) names an intermediate result using WITH. A subquery puts that result inside another query.',
  points: ['Name a CTE when its purpose helps readers follow a multi-step query.', 'Keep a short subquery inline when it is easy to understand on its own.', 'Compare the query plans in your database before assuming either form is faster.'],
  primary: { label: 'Open practice set 2', to: '/assignments/sql-practice-2', icon: 'askAssignment' },
  actions: [{ label: 'Make it shorter', prompt: 'Make it shorter' }],
};

export const memoAnswer: StudyAnswer = {
  intro: 'Read your memo as if you have 30 seconds to decide what to do.',
  points: ['Open with the recommendation and the action you want.', 'Replace long phrases with direct verbs. Try “to” instead of “in order to”.', 'Move supporting context after the recommendation and check the word limit.'],
  primary: { label: 'Open memo assignment', to: '/assignments/memo-rewrite', icon: 'askAssignment' },
};
export const interviewAnswer: StudyAnswer = {
  intro: 'Ask about a real event and let the participant describe it in their own words.',
  points: ['Try “Tell me about the last time you listed a product.”', 'Follow up with “What happened next?” and “What did you do?”', 'Avoid embedding your interpretation in the question, such as “Was the form confusing?”'],
  primary: { label: 'Open research assignment', to: '/assignments/research-plan', icon: 'askAssignment' },
};
export const airportAnswer: StudyAnswer = {
  intro: 'Practise these phrases aloud before your trip.',
  points: ['¿Dónde está la puerta de embarque? — Where is the boarding gate?', '¿A qué hora sale el vuelo? — What time does the flight leave?', '¿Puede repetirlo más despacio? — Could you repeat that more slowly?'],
  primary: { label: 'Open Spanish for Travelers', to: `/courses/${spanishId}`, icon: 'msgCourse' },
};

const h = (day: number, hour: number) => new Date(2026, 9, day, hour).getTime();
const seedChat = (id: string, title: string, courseId: string, at: number, question: string, answer: StudyAnswer): StudyChat => ({
  id, title, courseId, at, exchanges: [{ id: `${id}-1`, question, answer }],
});
const seedChats = [
  seedChat('dual-axis-charts', 'Dual-axis charts for execs', tableauId, h(23, 8), 'When is a dual-axis chart okay for an executive dashboard?', {
    intro: 'For executive dashboards, prefer a shared scale or two small charts over two vertical axes.',
    points: ['Use two stacked charts with the same time axis when metrics have different units.', 'Label each metric clearly, including its units and scale.'],
    sources: [lessonLink(tableauId, 19, 'Building a dashboard layout')],
    primary: { label: 'Open discussion', to: '/discussions/dual-axis-charts' },
    actions: [{ label: 'Quiz me on this', prompt: 'Quiz me on this' }],
  }),
  seedChat('cte-vs-subquery', 'CTE vs subquery, question 4', sqlId, h(22, 15), 'CTE or subquery for question 4?', cteAnswer),
  seedChat('plain-language-memo', 'Plain-language checklist for my memo', writingId, h(21, 14), 'What is a plain-language checklist for my memo?', memoAnswer),
  seedChat('interview-questions', "Interview questions that don't lead", uxId, h(15, 9), 'How do I write interview questions that are not leading?', interviewAnswer),
  seedChat('airport-phrases', 'Airport phrases to practice', spanishId, h(14, 9), 'Which Spanish airport phrases should I practise?', airportAnswer),
];

export function studyChats(state: AskAiState, enrolled: ReadonlySet<string>) {
  const chats = new Map(seedChats.filter((chat) => enrolled.has(chat.courseId!)).map((chat) => [chat.id, chat]));
  for (const chat of state.chats) chats.set(chat.id, chat);
  return [...chats.values()].sort((a, b) => b.at - a.at);
}

const demoMidnight = new Date(demoNow.getFullYear(), demoNow.getMonth(), demoNow.getDate()).getTime();
export function chatGroup(at: number) {
  if (at >= demoMidnight) return 'Today';
  if (at >= demoMidnight - ((demoNow.getDay() + 6) % 7) * 86_400_000) return 'This week';
  return 'Earlier';
}

