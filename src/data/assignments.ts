import { images } from '../lib/assets';
import type { Resource } from './courseDetail';

export type RubricCriterion = { criterion: string; desc: string; points: number };

export type SubmittedFile = { name: string; sizeKb: number; pages: number };

export type Grade = {
  gradedAt: number;
  scores: number[]; // per rubric criterion
  summary: string;
  strengths: string[];
  fixes: string[];
  commentsInPdf: number;
  certificate?: { id: string; completedAt: number };
};

export type AssignmentStatus = 'draft' | 'submitted' | 'graded';

/** What the student has done so far. Stored per assignment in the progress store. */
export type AssignmentState = {
  status: AssignmentStatus;
  file: SubmittedFile | null;
  note: string;
  savedAt: number | null;
  submittedAt: number | null;
  grade?: Grade;
};

export type Grader = { name: string; short: string; initials: string };

export type AssignmentDef = {
  id: string;
  courseId: string;
  lesson: number;
  totalLessons: number;
  title: string;
  points: number;
  grader: Grader;
  gradeWithinDays: number;
  due: number;
  latePolicy: string;
  maxPages: number;
  maxMb: number;
  brief: string;
  requirements: string[];
  rubric: RubricCriterion[];
  files: Resource[];
  cover: string;
  seed: AssignmentState;
  /** When the instructor publishes it to the Assignments list. Hidden from the list before that. */
  listFrom?: number;
};

const at = (m: number, d: number, h = 0, min = 0) => new Date(2026, m - 1, d, h, min).getTime();
const rina: Grader = { name: 'Dr. Rina Putri', short: 'Rina', initials: 'RP' };
const maya: Grader = { name: 'Maya Lestari', short: 'Maya', initials: 'ML' };
const budi: Grader = { name: 'Budi Santoso', short: 'Budi', initials: 'BS' };
const adi: Grader = { name: 'Adi Nugraha', short: 'Adi', initials: 'AN' };

/** A past assignment that is already graded. Fills in the parts that do not vary. */
function graded(p: {
  id: string;
  courseId: string;
  lesson: number;
  totalLessons: number;
  title: string;
  points: number;
  grader: Grader;
  due: number;
  submittedAt: number;
  gradedAt: number;
  rubric: [string, string, number][];
  scores: number[];
  cover: string;
  summary: string;
}): AssignmentDef {
  return {
    id: p.id,
    courseId: p.courseId,
    lesson: p.lesson,
    totalLessons: p.totalLessons,
    title: p.title,
    points: p.points,
    grader: p.grader,
    gradeWithinDays: 3,
    due: p.due,
    latePolicy: '−5 pts per day, up to 2 days',
    maxPages: 4,
    maxMb: 10,
    brief: 'Graded earlier in the course. Open the feedback to see the comments.',
    requirements: ['One PDF, up to 4 pages and 10 MB'],
    rubric: p.rubric.map(([criterion, desc, points]) => ({ criterion, desc, points })),
    files: [{ id: `${p.id}-graded`, title: 'Graded copy with comments', type: 'pdf', meta: 'PDF · 1.2 MB' }],
    cover: p.cover,
    seed: {
      status: 'graded',
      file: { name: `${p.id}-rafael.pdf`, sizeKb: 860, pages: 2 },
      note: '',
      savedAt: p.submittedAt,
      submittedAt: p.submittedAt,
      grade: { gradedAt: p.gradedAt, scores: p.scores, summary: p.summary, strengths: [], fixes: [], commentsInPdf: 2 },
    },
  };
}

export const assignments: AssignmentDef[] = [
  {
    id: 'dashboard-critique',
    courseId: 'data-visualization-tableau',
    lesson: 20,
    totalLessons: 24,
    title: 'Dashboard critique',
    points: 100,
    grader: rina,
    gradeWithinDays: 3,
    due: at(10, 28, 23, 59),
    latePolicy: '−10 pts per day, up to 3 days',
    maxPages: 4,
    maxMb: 10,
    brief:
      'Pick one public dashboard (for example from Tableau Public) and write a short critique of it, then sketch how you would improve it using what you learned in Section 3.',
    requirements: [
      'One PDF, up to 4 pages and 10 MB',
      'A screenshot of the original dashboard with its link',
      'Three strengths and three problems, each tied to a principle',
      'One improved layout sketch (photo or digital)',
    ],
    rubric: [
      { criterion: 'Layout and reading order', desc: 'Clear grid, focal chart, logical flow', points: 30 },
      { criterion: 'Chart choice', desc: 'Right chart for each question', points: 30 },
      { criterion: 'Interactivity', desc: 'Filters and actions explained', points: 20 },
      { criterion: 'Written critique', desc: 'Specific, kind, tied to principles', points: 20 },
    ],
    files: [
      { id: 'critique-template', title: 'Critique template', type: 'pdf', meta: 'PDF · 2.4 MB' },
      { id: 'tableau-gallery', title: 'Tableau Public gallery', type: 'link', meta: 'Website · docs.naluree.com', url: 'https://public.tableau.com/app/discover' },
    ],
    cover: images.continueMedia,
    seed: {
      status: 'draft',
      file: { name: 'dashboard-critique-rafael.pdf', sizeKb: 2150, pages: 3 },
      note: 'I picked the Global Superstore dashboard. My sketch moves profit by region to the top and replaces the pie chart with sorted bars.',
      savedAt: at(10, 23, 10, 5),
      submittedAt: null,
    },
  },
  {
    id: 'final-dashboard-project',
    courseId: 'data-visualization-tableau',
    lesson: 24,
    totalLessons: 24,
    title: 'Final project: sales dashboard',
    points: 100,
    grader: rina,
    gradeWithinDays: 5,
    due: at(11, 6, 23, 59),
    latePolicy: '−10 pts per day, up to 3 days',
    maxPages: 6,
    maxMb: 20,
    brief:
      'Build a one-page sales dashboard from the Superstore data that answers one business question, then explain your design choices.',
    requirements: [
      'One PDF, up to 6 pages and 20 MB',
      'A link to your published Tableau Public dashboard',
      'The business question in one sentence',
      'A short note on each chart and why you chose it',
    ],
    rubric: [
      { criterion: 'Business question', desc: 'One clear question the dashboard answers', points: 20 },
      { criterion: 'Chart choice', desc: 'Right chart for each part of the answer', points: 30 },
      { criterion: 'Layout and interaction', desc: 'Reading order, filters, actions', points: 30 },
      { criterion: 'Design notes', desc: 'Choices tied to course principles', points: 20 },
    ],
    files: [
      { id: 'superstore-data', title: 'Superstore sample data', type: 'pdf', meta: 'XLSX · 3.1 MB' },
      { id: 'tableau-gallery-final', title: 'Tableau Public gallery', type: 'link', meta: 'Website · docs.naluree.com', url: 'https://public.tableau.com/app/discover' },
    ],
    cover: images.continueMedia,
    seed: { status: 'draft', file: null, note: '', savedAt: null, submittedAt: null },
    listFrom: at(10, 30, 9, 0),
  },
  {
    id: 'memo-rewrite',
    courseId: 'business-writing-essentials',
    lesson: 6,
    totalLessons: 12,
    title: 'Memo rewrite: plain language',
    points: 40,
    grader: budi,
    gradeWithinDays: 3,
    due: at(10, 22, 23, 59),
    latePolicy: '−5 pts per day, up to 2 days',
    maxPages: 1,
    maxMb: 5,
    brief: 'Rewrite the 410-word policy memo from lesson 6 so a new employee can act on it after one read.',
    requirements: ['One PDF, a single page', 'Under 250 words', 'The decision or ask in the first two lines', 'A short note on your three biggest changes'],
    rubric: [
      { criterion: 'Plain words', desc: 'Everyday words, no jargon', points: 15 },
      { criterion: 'Decision first', desc: 'The ask is in the first two lines', points: 10 },
      { criterion: 'Structure', desc: 'Short paragraphs, one idea in each', points: 10 },
      { criterion: 'Mechanics', desc: 'Grammar, spelling and tone', points: 5 },
    ],
    files: [
      { id: 'policy-memo', title: 'Original policy memo', type: 'pdf', meta: 'PDF · 310 KB' },
      { id: 'plain-words', title: 'Plain language word list', type: 'link', meta: 'Website · docs.naluree.com', url: 'https://www.plainlanguage.gov/guidelines/words/' },
    ],
    cover: images.assignmentSubmitted,
    seed: {
      status: 'submitted',
      file: { name: 'memo-rewrite-rafael.pdf', sizeKb: 412, pages: 1 },
      note: 'I cut the memo to 240 words, moved the request to the first line, and swapped the jargon for plain words.',
      savedAt: at(10, 21, 14, 30),
      submittedAt: at(10, 21, 14, 32),
    },
  },
  {
    id: 'research-plan',
    courseId: 'ux-research-fundamentals',
    lesson: 18,
    totalLessons: 18,
    title: 'Final project: research plan',
    points: 100,
    grader: adi,
    gradeWithinDays: 5,
    due: at(10, 12, 23, 59),
    latePolicy: '−10 pts per day, up to 3 days',
    maxPages: 8,
    maxMb: 10,
    brief: 'Plan a round of six interviews for a marketplace seller tool: goals, research questions, recruiting, interview guide and how you will analyse the notes.',
    requirements: ['One PDF, up to 8 pages', 'Three to five research questions', 'A recruiting plan with a screener', 'An interview guide and an analysis plan'],
    rubric: [
      { criterion: 'Research questions', desc: 'Focused and answerable', points: 25 },
      { criterion: 'Participants and recruiting', desc: 'Right people, realistic plan', points: 25 },
      { criterion: 'Interview guide', desc: 'Open, non-leading questions', points: 25 },
      { criterion: 'Analysis plan', desc: 'Clear path from notes to insights', points: 25 },
    ],
    files: [
      { id: 'graded-copy', title: 'Graded copy with comments', type: 'pdf', meta: 'PDF · 2.0 MB' },
      { id: 'plan-template', title: 'Research plan template', type: 'pdf', meta: 'PDF · 640 KB' },
    ],
    cover: images.assignmentGraded,
    seed: {
      status: 'graded',
      file: { name: 'research-plan-rafael.pdf', sizeKb: 1840, pages: 7 },
      note: 'I narrowed the plan to new sellers in their first 90 days, since that is where most drop-off happens.',
      savedAt: at(10, 11, 9, 10),
      submittedAt: at(10, 11, 9, 15),
      grade: {
        gradedAt: at(10, 14, 16, 20),
        scores: [23, 24, 22, 23],
        summary: 'A clear, well-scoped plan. Fix the two leading questions before you run real sessions and it is ready to use.',
        strengths: ['Research questions are focused and answerable', 'Recruiting plan is realistic for 6 interviews'],
        fixes: ["Reword Q4 and Q7 so they don't lead the participant", 'Add a backup if fewer than 6 sellers reply'],
        commentsInPdf: 3,
        certificate: { id: 'NAL-2026-004821', completedAt: at(10, 15, 11, 0) },
      },
    },
  },
  {
    id: 'sql-practice-2',
    courseId: 'sql-for-analysts',
    lesson: 9,
    totalLessons: 21,
    title: 'SQL practice set 2',
    points: 50,
    grader: maya,
    gradeWithinDays: 2,
    due: at(10, 24, 23, 59),
    latePolicy: '−5 pts per day, up to 2 days',
    maxPages: 6,
    maxMb: 5,
    brief: 'Answer eight questions about the bookstore database with GROUP BY, HAVING and joins. Paste each query and its first five result rows.',
    requirements: ['One PDF, up to 6 pages', 'All eight queries, formatted', 'The first five rows of each result', 'One sentence on what each result tells you'],
    rubric: [
      { criterion: 'Correct results', desc: 'Each query returns the right rows', points: 25 },
      { criterion: 'Query quality', desc: 'Readable, no needless subqueries', points: 15 },
      { criterion: 'Explanations', desc: 'Plain sentence per result', points: 10 },
    ],
    files: [
      { id: 'sql-set-2-questions', title: 'Practice set 2 questions', type: 'pdf', meta: 'PDF · 180 KB' },
      { id: 'bookstore-db', title: 'Bookstore sample database', type: 'link', meta: 'Website · docs.naluree.com', url: 'https://www.sqlitetutorial.net/sqlite-sample-database/' },
    ],
    cover: images.courseSql,
    seed: { status: 'draft', file: null, note: '', savedAt: null, submittedAt: null },
  },
  {
    id: 'leadership-reflection',
    courseId: 'leadership-basics',
    lesson: 3,
    totalLessons: 14,
    title: 'Reflection essay: your leadership style',
    points: 30,
    grader: { name: 'Sari Dewi', short: 'Sari', initials: 'SD' },
    gradeWithinDays: 4,
    due: at(10, 26, 23, 59),
    latePolicy: '−3 pts per day, up to 3 days',
    maxPages: 2,
    maxMb: 5,
    brief: 'Write 500 to 700 words on how you lead today, using the four styles from lesson 3. Use one real situation from work or study.',
    requirements: ['One PDF, up to 2 pages', '500 to 700 words', 'One real situation, described briefly', 'One habit you will try next month'],
    rubric: [
      { criterion: 'Self-awareness', desc: 'Honest, specific about your style', points: 10 },
      { criterion: 'Use of the model', desc: 'Ties the situation to the four styles', points: 10 },
      { criterion: 'Next step', desc: 'One concrete habit to try', points: 5 },
      { criterion: 'Writing', desc: 'Clear and well organised', points: 5 },
    ],
    files: [{ id: 'styles-cheatsheet', title: 'Four styles cheat sheet', type: 'pdf', meta: 'PDF · 220 KB' }],
    cover: images.courseLeadership,
    seed: {
      status: 'draft',
      file: null,
      note: 'Situation: running the weekly stand-up when two teammates disagreed on scope.',
      savedAt: null,
      submittedAt: null,
    },
  },
  // Graded earlier this term.
  graded({
    id: 'usability-test-script', courseId: 'ux-research-fundamentals', lesson: 12, totalLessons: 18,
    title: 'Usability test script', points: 50, grader: adi, due: at(9, 28, 23, 59), submittedAt: at(9, 27, 20, 10), gradedAt: at(9, 30, 15, 0),
    rubric: [['Tasks', 'Realistic, goal-based tasks', 20], ['Neutral wording', 'No hints in the prompts', 20], ['Logistics', 'Consent, timing, roles', 10]],
    scores: [19, 18, 9], cover: images.courseUxResearch,
    summary: 'Realistic tasks and neutral prompts. Plan a little more time for the warm-up.',
  }),
  graded({
    id: 'sql-practice-1', courseId: 'sql-for-analysts', lesson: 5, totalLessons: 21,
    title: 'SQL practice set 1', points: 50, grader: maya, due: at(10, 3, 23, 59), submittedAt: at(10, 2, 21, 40), gradedAt: at(10, 5, 10, 30),
    rubric: [['Correct results', 'Each query returns the right rows', 25], ['Query quality', 'Readable, no needless subqueries', 15], ['Explanations', 'Plain sentence per result', 10]],
    scores: [23, 13, 8], cover: images.courseSql,
    summary: 'All results correct except Q6. Alias your columns so the output reads well.',
  }),
  graded({
    id: 'sql-joins-worksheet', courseId: 'sql-for-analysts', lesson: 7, totalLessons: 21,
    title: 'Joins worksheet', points: 30, grader: maya, due: at(10, 10, 23, 59), submittedAt: at(10, 9, 19, 5), gradedAt: at(10, 12, 9, 45),
    rubric: [['Join choice', 'Inner, left or anti join where it fits', 15], ['Correct results', 'Row counts match', 15]],
    scores: [14, 13], cover: images.courseSql,
    summary: 'Good instinct for left joins. Check row counts after each join.',
  }),
  graded({
    id: 'sql-filtering', courseId: 'sql-for-analysts', lesson: 3, totalLessons: 21,
    title: 'Filtering and sorting drills', points: 50, grader: maya, due: at(9, 22, 23, 59), submittedAt: at(9, 22, 18, 0), gradedAt: at(9, 25, 11, 0),
    rubric: [['Correct results', 'Right rows in the right order', 30], ['Query quality', 'Readable and consistent', 20]],
    scores: [26, 17], cover: images.courseSql,
    summary: 'Solid. Watch the NULL handling in Q4 and Q9.',
  }),
  graded({
    id: 'first-viz', courseId: 'data-visualization-tableau', lesson: 8, totalLessons: 24,
    title: 'First viz: sales by region', points: 50, grader: rina, due: at(9, 16, 23, 59), submittedAt: at(9, 15, 22, 0), gradedAt: at(9, 18, 14, 0),
    rubric: [['Chart choice', 'Right chart for the question', 20], ['Labels and colour', 'Readable, purposeful colour', 20], ['Insight', 'One clear takeaway', 10]],
    scores: [18, 17, 8], cover: images.continueMedia,
    summary: 'A clear bar chart. Drop the extra colours and let the takeaway stand out.',
  }),
  graded({
    id: 'chart-makeover', courseId: 'data-visualization-tableau', lesson: 14, totalLessons: 24,
    title: 'Chart makeover', points: 100, grader: rina, due: at(10, 7, 23, 59), submittedAt: at(10, 7, 20, 30), gradedAt: at(10, 9, 16, 0),
    rubric: [['Diagnosis', 'Problems named and explained', 30], ['Redesign', 'Better chart for the same data', 40], ['Write-up', 'Short and specific', 30]],
    scores: [26, 34, 24], cover: images.continueMedia,
    summary: 'Sharp diagnosis. The redesign works, but the axis still starts above zero.',
  }),
  graded({
    id: 'email-busy-reader', courseId: 'business-writing-essentials', lesson: 2, totalLessons: 12,
    title: 'Email to a busy reader', points: 40, grader: budi, due: at(9, 14, 23, 59), submittedAt: at(9, 14, 17, 0), gradedAt: at(9, 16, 10, 0),
    rubric: [['Subject line', 'Says what the reader must do', 10], ['Ask first', 'Request in the first line', 15], ['Brevity', 'Under 120 words', 15]],
    scores: [9, 13, 12], cover: images.courseBusinessWriting,
    summary: 'Strong subject line. Cut the second paragraph and it is perfect.',
  }),
  graded({
    id: 'summary-paragraph', courseId: 'business-writing-essentials', lesson: 4, totalLessons: 12,
    title: 'One-paragraph summary', points: 30, grader: budi, due: at(9, 30, 23, 59), submittedAt: at(9, 30, 21, 0), gradedAt: at(10, 2, 11, 0),
    rubric: [['Main point', 'Stated in the first sentence', 15], ['Brevity', 'Under 100 words', 15]],
    scores: [13, 12], cover: images.courseBusinessWriting,
    summary: 'The main point is clear. Two sentences repeat the same idea.',
  }),
];

export const getAssignment = (id: string) => assignments.find((a) => a.id === id) ?? null;
export const getAssignmentForLesson = (courseId: string, lesson: number) =>
  assignments.find((a) => a.courseId === courseId && a.lesson === lesson) ?? null;

export const formatFileSize = (kb: number) => (kb >= 1000 ? `${(kb / 1000).toFixed(1)} MB` : `${kb} KB`);
