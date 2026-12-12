import { enrolledCourses, type EnrolledCourse } from './courses';
import { catalogLessonSections, catalogUnits, findCatalogCourse } from './catalog';

/** Mock course-home data. The Tableau course mirrors the design; other courses get a generated outline. */

export type LessonType = 'video' | 'quiz' | 'assignment';

export type Lesson = {
  number: number;
  title: string;
  type: LessonType;
  minutes: number;
  /** Quiz score or assignment due date shown in the meta line. */
  note?: string;
};

export type CourseSection = { title: string; lessons: Lesson[] };

export type Announcement = { id: string; title: string; body: string; postedAt: Date; author: string };

export type Resource = { id: string; title: string; type: 'pdf' | 'slides' | 'link'; meta: string; url?: string };

export type Thread = {
  id: string;
  author: string;
  initials: string;
  lesson?: number;
  title: string;
  body: string;
  replies: number;
  postedAt: Date;
  resolved?: boolean;
};

export type ComingUpItem = {
  id: string;
  kind: 'assignment' | 'live';
  title: string;
  meta: string;
  timing: string;
  href: string;
};

export type CourseDetail = {
  course: EnrolledCourse;
  level: string;
  instructorInitials: string;
  duration: string;
  /** Number of lessons finished; the next one is the current lesson. */
  completedLessons: number;
  timeLeft: string;
  pace: string;
  timeSpent: string;
  sections: CourseSection[];
  announcements: Announcement[];
  resources: Resource[];
  threads: Thread[];
  discussionCount: number;
  comingUp: ComingUpItem[];
};

const at = (month: number, day: number, h = 9, m = 0) => new Date(2026, month - 1, day, h, m);
const v = (number: number, title: string, minutes: number): Lesson => ({ number, title, type: 'video', minutes });

const tableauSections: CourseSection[] = [
  {
    title: 'Section 1: Foundations',
    lessons: [
      v(1, 'Welcome to the course', 4),
      v(2, 'Why visualize data', 8),
      v(3, 'Installing Tableau Desktop', 6),
      v(4, 'Connecting to a data source', 10),
      v(5, 'Dimensions and measures', 12),
      { number: 6, title: 'Quiz: Foundations check', type: 'quiz', minutes: 8, note: 'scored 88%' },
    ],
  },
  {
    title: 'Section 2: Building charts',
    lessons: [
      v(7, 'Your first bar chart', 11),
      v(8, 'Line charts for trends', 9),
      v(9, 'Scatter plots and correlation', 12),
      v(10, 'Maps and geographic data', 14),
      v(11, 'Color and accessibility', 10),
      v(12, 'Labels, tooltips and annotations', 9),
    ],
  },
  {
    title: 'Section 3: Dashboards',
    lessons: [
      v(13, 'Dashboard planning', 10),
      v(14, 'Choosing the right chart', 12),
      v(15, 'Filters and parameters', 14),
      { number: 16, title: 'Quiz: Chart types check', type: 'quiz', minutes: 9, note: 'scored 85%' },
      v(17, 'Calculated fields', 15),
      v(18, 'Interactivity with actions', 13),
      v(19, 'Building a dashboard layout', 12),
      { number: 20, title: 'Assignment: Dashboard critique', type: 'assignment', minutes: 25, note: 'due Oct 28' },
    ],
  },
  {
    title: 'Section 4: Publishing and storytelling',
    lessons: [
      v(21, 'Storytelling with stories', 15),
      v(22, 'Publishing to Tableau Public', 18),
      { number: 23, title: 'Quiz: Final check', type: 'quiz', minutes: 12 },
      { number: 24, title: 'Final project', type: 'assignment', minutes: 25, note: 'due Nov 15' },
    ],
  },
];

const tableau: Omit<CourseDetail, 'course'> = {
  level: 'Beginner',
  instructorInitials: 'RP',
  duration: '6h 20m',
  completedLessons: 18,
  timeLeft: '1h 35m left',
  pace: 'about 1 week at your pace',
  timeSpent: '4h 45m',
  sections: tableauSections,
  announcements: [
    {
      id: 'a1',
      title: 'Live Q&A today at 15:00',
      body: 'Bring your dashboard drafts. We will review three of them live and talk through layout choices before the critique assignment is due.',
      postedAt: at(10, 22, 10, 15),
      author: 'Dr. Rina Putri',
    },
  ],
  resources: [
    { id: 'r1', title: 'Chart chooser cheat sheet', type: 'pdf', meta: 'PDF · 2.4 MB' },
    { id: 'r2', title: 'Section 3 slides: Dashboards', type: 'slides', meta: 'Slides · 24 slides' },
    { id: 'r3', title: 'Superstore sample dataset', type: 'link', meta: 'Website · docs.naluree.com', url: 'https://docs.naluree.com' },
  ],
  threads: [
    {
      id: 't1',
      author: 'Ayu Lestari',
      initials: 'AL',
      lesson: 18,
      title: 'Filter action resets when I switch sheets',
      body: 'My filter action clears every time I move to another dashboard tab. Is there a setting to keep the selection?',
      replies: 4,
      postedAt: at(10, 22, 20, 12),
      resolved: true,
    },
    {
      id: 't2',
      author: 'Dimas Pratama',
      initials: 'DP',
      lesson: 17,
      title: 'When to use a calculated field vs a table calculation?',
      body: 'Both seem to give me the same running total. What is the practical difference?',
      replies: 6,
      postedAt: at(10, 21, 14, 40),
    },
    {
      id: 't3',
      author: 'Sinta Maharani',
      initials: 'SM',
      lesson: 15,
      title: 'Parameter not showing in the dashboard',
      body: 'I created a parameter but cannot find the control on the dashboard. Where do I turn it on?',
      replies: 2,
      postedAt: at(10, 19, 9, 5),
    },
  ],
  discussionCount: 12,
  comingUp: [
    {
      id: 'c1',
      kind: 'assignment',
      title: 'Assignment: Dashboard critique',
      meta: 'Lesson 20 · submit a PDF',
      timing: 'Due Oct 28',
      href: '/assignments/dashboard-critique',
    },
    {
      id: 'c2',
      kind: 'live',
      title: 'Live Q&A: Dashboard design',
      meta: 'With Dr. Rina Putri · 60 min',
      timing: 'Today 15:00',
      href: '/calendar?event=live-qa-dashboard',
    },
  ],
};

/** A plain outline for courses the design does not detail: sections of up to six video lessons. */
function generatedDetail(course: EnrolledCourse): CourseDetail {
  const done = Math.round((course.progress / 100) * course.lessons);
  const catalog = enrolledCourses.some(({ id }) => id === course.id) ? undefined : findCatalogCourse(course.id);
  const sections: CourseSection[] = catalog ? catalogLessonSections(catalog) : [];
  for (let start = 1; !catalog && start <= course.lessons; start += 6) {
    const lessons: Lesson[] = [];
    for (let n = start; n < start + 6 && n <= course.lessons; n++) lessons.push(v(n, `Lesson ${n}`, 8 + ((n * 5) % 9)));
    sections.push({ title: `Section ${sections.length + 1}`, lessons });
  }
  const left = sections.flatMap((s) => s.lessons).filter((l) => l.number > done).reduce((m, l) => m + l.minutes, 0);
  const total = sections.flatMap((s) => s.lessons).reduce((m, l) => m + l.minutes, 0);
  const hm = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h ${min % 60}m` : `${min}m`);
  return {
    course,
    level: catalog?.level ?? 'Beginner',
    instructorInitials: course.instructor
      .split(' ')
      .filter((w) => !w.endsWith('.'))
      .map((w) => w[0])
      .join('')
      .slice(0, 2),
    duration: hm(catalog?.minutes ?? total),
    completedLessons: done,
    timeLeft: left ? `${hm(left)} left` : 'Finished',
    pace: left ? 'at your current pace' : 'certificate ready',
    timeSpent: hm(total - left),
    sections,
    announcements: [],
    resources: [],
    threads: [],
    discussionCount: 0,
    comingUp: [],
  };
}

export function getCourseDetail(id: string, courses: EnrolledCourse[] = enrolledCourses): CourseDetail | null {
  const course = courses.find((c) => c.id === id);
  if (!course) return null;
  return id === 'data-visualization-tableau' ? { course, ...tableau } : generatedDetail(course);
}

/** Flat lesson list for the Tableau course, used by the dashboard outline modal. */
export const tableauLessons = tableauSections.flatMap((s) => s.lessons);

/* ---------- Lesson player content ---------- */

export type TimedLine = { at: number; text: string };

export type LessonContent = {
  lesson: Lesson;
  section: CourseSection;
  durationSec: number;
  /** Where a learner who has never opened the lesson starts (the design shows 03:12). */
  startAt: number;
  description: string;
  keyPoints: TimedLine[];
  transcript: TimedLine[];
  resource?: Resource;
  seedNotes: { id: string; at: number; text: string }[];
};

const tableauLesson19: Omit<LessonContent, 'lesson' | 'section'> = {
  durationSec: 12 * 60 + 40,
  startAt: 3 * 60 + 12,
  description:
    'Turn the charts you built in lessons 13 to 18 into one dashboard people can read in ten seconds: a clear grid, a single focal chart and filters that apply everywhere.',
  keyPoints: [
    { at: 65, text: 'Plan the reading order with a 12-column grid' },
    { at: 270, text: 'Pick one focal chart and size the rest around it' },
    { at: 495, text: 'Apply one filter to every sheet with dashboard actions' },
  ],
  transcript: [
    { at: 0, text: 'Welcome back. In this lesson we put everything from section three onto one canvas.' },
    { at: 28, text: 'Start by opening a new dashboard and setting a fixed size of 1200 by 800.' },
    { at: 65, text: 'Before dragging anything in, sketch the reading order: top left first, then across.' },
    { at: 118, text: 'A 12-column grid keeps the gaps even. Add layout containers for each row.' },
    { at: 192, text: 'Notice how the KPI tiles sit in one horizontal container so they share the width.' },
    { at: 240, text: 'Now drag in the sales trend sheet. This is going to be our focal chart.' },
    { at: 270, text: 'Give the focal chart the most room, roughly two thirds of the width.' },
    { at: 340, text: 'Supporting charts go to the right and below, at a smaller size.' },
    { at: 410, text: 'Remove sheet titles you do not need, the dashboard title already says it.' },
    { at: 495, text: 'Now the filters. Use a dashboard action so one click filters every sheet.' },
    { at: 560, text: 'Set the action to run on select and to keep filtered values when cleared.' },
    { at: 640, text: 'Test it: click a region and watch every chart update together.' },
    { at: 705, text: 'In the next lesson you will critique a dashboard using this same checklist.' },
  ],
  resource: {
    id: 'r-layout',
    title: 'Dashboard layout template',
    type: 'link',
    meta: 'Website · docs.naluree.com',
    url: 'https://docs.naluree.com',
  },
  seedNotes: [
    { id: 'n1', at: 70, text: 'Reading order: KPIs → trend → breakdown. Sketch it first.' },
    { id: 'n2', at: 150, text: 'Use horizontal containers for tile rows so widths stay equal.' },
    { id: 'n3', at: 192, text: 'Fixed size 1200 × 800 for the final project too.' },
  ],
};

const pad = (n: number) => String(n).padStart(2, '0');
export const formatClock = (sec: number) => `${pad(Math.floor(sec / 60))}:${pad(Math.floor(sec % 60))}`;

export function getLessonContent(detail: CourseDetail, number: number): LessonContent | null {
  for (const section of detail.sections) {
    const lesson = section.lessons.find((l) => l.number === number);
    if (!lesson) continue;
    if (detail.course.id === 'data-visualization-tableau' && number === 19) return { lesson, section, ...tableauLesson19 };
    const catalog = enrolledCourses.some(({ id }) => id === detail.course.id) ? undefined : findCatalogCourse(detail.course.id);
    const catalogLesson = catalog && catalogUnits(catalog).flatMap(({ lessons }) => lessons)[number - 1];
    const durationSec = catalogLesson?.seconds ?? lesson.minutes * 60;
    const step = Math.floor(durationSec / 4);
    const topic = section.title.replace(/^Section \d+: /, '');
    return {
      lesson,
      section,
      durationSec,
      startAt: 0,
      description:
        lesson.type === 'quiz'
          ? `A short check on ${topic.toLowerCase()}. You can retake it as often as you like; your best score counts.`
          : lesson.type === 'assignment'
            ? `Put ${topic.toLowerCase()} into practice. Your instructor grades the submission and leaves written feedback.`
            : `${lesson.title} is part of ${topic}. Watch the walkthrough, then try it on your own data before moving on.`,
      keyPoints: [],
      transcript: lesson.type !== 'video' ? [] : [
        { at: 0, text: `Welcome to “${lesson.title}”.` },
        { at: step, text: 'Let us start with a quick example you can follow along with.' },
        { at: step * 2, text: 'Here is the most common mistake, and how to avoid it.' },
        { at: step * 3, text: 'To wrap up, try the exercise in the resources before the next lesson.' },
      ],
      seedNotes: [],
    };
  }
  return null;
}
