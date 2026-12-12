import { assignments, type AssignmentDef, type AssignmentState } from '../../data/assignments';
import {
  aiSuggestions, airportAnswer, assignmentLink, chartPractice, cteAnswer, dashboardSummary, interviewAnswer, lessonLink, memoAnswer,
  spanishId, sqlId, tableauId, uxId, writingId, type StudyAnswer, type StudyLink,
} from '../../data/askAi';
import { getCourseDetail, getLessonContent } from '../../data/courseDetail';
import type { EnrolledCourse, SavedCourse } from '../../data/courses';
import { demoNow } from '../../data/dashboard';
import { formatMinutes, formatShortDate } from '../../lib/format';

type Input = {
  question: string;
  scope?: string;
  courses: EnrolledCourse[];
  saved: SavedCourse[];
  assignmentState: Record<string, AssignmentState>;
  dailyGoal: number;
  weeklyGoal: number;
  quizAverage?: number;
  previous?: StudyAnswer;
  attachmentName?: string;
  attachmentText?: string;
};
const lower = (value: string) => value.toLowerCase().replace(/[‘’]/g, "'");
const catalogLink: StudyLink = { label: 'Open Courses', to: '/courses', icon: 'msgCourse' };
const clock = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const dueDay = (at: number) => formatShortDate(new Date(at));

function highlights(assignment: AssignmentDef) {
  return assignment.rubric.map(({ criterion, points }) => `${criterion.replace(' and reading order', '')} ${points}`).join(' · ');
}

function assignmentHelp(assignment: AssignmentDef, input: Input, text: string): StudyAnswer {
  const saved = input.assignmentState[assignment.id] ?? assignment.seed;
  const main = assignmentLink(assignment);
  const rubric = assignment.rubric.map(({ criterion, desc, points }) => `${criterion} (${points} pts): ${desc}.`);
  if (/\b(write|complete|solve|do|tulis(?:kan)?|kerjakan|buatkan|selesaikan)\b/.test(text) && !/outline|rubric|rubrik|check|review/.test(text)) {
    const draftTime = saved.savedAt ? `Uses your draft saved ${new Date(saved.savedAt).toDateString() === demoNow.toDateString() ? 'today' : dueDay(saved.savedAt)} at ${clock(saved.savedAt)}` : 'Paste an excerpt to compare it with the rubric';
    return {
      kind: 'graded',
      intro: `I can't write this one for you. ${assignment.title} is graded by ${assignment.grader.name}, so the words need to be yours. Here's how I can help you get it done:`,
      assignmentId: assignment.id,
      primary: main,
      actions: [
        { label: 'Turn the rubric into an outline', detail: highlights(assignment), icon: 'askOutline', prompt: 'Turn the rubric into an outline' },
        { label: 'Check my draft against the rubric', detail: draftTime, icon: 'askReview', prompt: 'Check my draft against the rubric' },
        { label: "Explain a principle I'm unsure about", detail: assignment.id === 'dashboard-critique' ? 'For example reading order or chart choice' : 'Use one criterion as a starting point', icon: 'askPrinciple', prompt: "Explain a principle I'm unsure about" },
      ],
    };
  }

  if (/draft|review|check|cek/.test(text)) {
    const draft = input.attachmentText || saved.note;
    return {
      intro: draft ? 'Use these checks to review the draft you shared or the notes saved with this assignment.' : 'Paste a draft excerpt or attach plain-text notes to review them against the rubric.',
      points: rubric,
      extra: draft ? { title: 'Draft excerpt to check', bullets: [draft.trim().slice(0, 320)] } : undefined,
      primary: main,
      assignmentId: assignment.id,
    };
  }

  if (/principle|unsure|prinsip/.test(text)) {
    return {
      intro: assignment.id === 'dashboard-critique' ? 'Reading order is the order in which the viewer notices information. Lead with the chart that answers the dashboard’s main question.' : 'Start with the first rubric criterion and look for evidence that your draft satisfies it.',
      points: rubric.slice(0, 2),
      assignmentId: assignment.id,
      primary: main,
    };
  }

  return {
    intro: `Use this outline for ${assignment.title}, due ${dueDay(assignment.due)} at ${clock(assignment.due)}.`,
    points: rubric,
    extra: { title: 'Before you submit', bullets: assignment.requirements },
    primary: main,
    assignmentId: assignment.id,
  };
}

function planTime(weekly: number, daily: number): StudyAnswer {
  const sessionMinutes = Math.ceil(weekly / 5);
  return {
    intro: `Your weekly goal is ${formatMinutes(weekly)}. Spread it across five sessions of about ${formatMinutes(sessionMinutes)}.`,
    points: ['Pick a consistent time on weekdays.', 'Start each session with one lesson or practice task and note what you learned.', `On busy days, aim for your daily target of ${formatMinutes(daily)} and move the remaining time to the weekend.`],
    primary: { label: 'Open learning progress', to: '/progress' },
  };
}

export function answerStudyQuestion(input: Input): { answer: StudyAnswer; courseId?: string; title?: string; crumb?: string } {
  const text = lower(input.question);
  const course = input.courses.find((item) => lower(item.title) === text || text.includes(lower(item.title))) ??
    input.courses.find((item) => item.id === input.scope);
  const hasCourse = (id: string) => input.courses.some((item) => item.id === id);
  const assignment = assignments.find((item) => hasCourse(item.courseId) && text.includes(lower(item.title))) ??
    assignments.find((item) => item.id === input.previous?.assignmentId && hasCourse(item.courseId));
  const shortened = /make it shorter|ringkas jawaban/.test(text);
  if (shortened && input.previous) {
    return { courseId: course?.id, answer: {
      intro: input.previous === dashboardSummary || input.previous.intro === dashboardSummary.intro
        ? 'Lead with the main KPI, group related charts, and keep shared filters in one place.'
        : [input.previous.intro, input.previous.points?.[0]].filter(Boolean).join(' '),
      sources: input.previous.sources, primary: input.previous.primary, assignmentId: input.previous.assignmentId,
    } };
  }

  if (hasCourse(tableauId) && /quiz me on this|quiz me on chart types|practice chart types|kuis.*(chart|grafik)/.test(text)) {
    return { courseId: tableauId, title: 'Chart types practice', answer: {
      kind: 'quiz',
      intro: `Here are ${chartPractice.length} practice questions like the ones you missed in Chart types check. This is practice only, so your quiz average${input.quizAverage === undefined ? '' : ` (${input.quizAverage}%)`} won't change.`,
      quiz: chartPractice,
      primary: { ...lessonLink(tableauId, 16, 'Chart types check'), label: 'Open lesson 16', icon: 'msgCourse' },
    } };
  }
  if (hasCourse(tableauId) && (!course || course.id === tableauId) && /lesson\s*19|pelajaran\s*19|building a dashboard layout/.test(text)) {
    return { courseId: tableauId, title: 'Lesson 19 summary for the Q&A', crumb: 'Lesson 19 summary', answer: dashboardSummary };
  }
  if (assignment) return {
    courseId: assignment.courseId,
    title: `${assignment.title} help`,
    answer: assignmentHelp(assignment, input, text),
  };
  if (hasCourse(sqlId) && /\b(cte|subquery)\b/.test(text)) return { courseId: sqlId, title: 'CTE vs subquery', answer: cteAnswer };
  if (hasCourse(writingId) && /plain.language|memo|bahasa sederhana/.test(text)) return { courseId: writingId, answer: memoAnswer };
  if (hasCourse(uxId) && /interview|wawancara|leading question/.test(text)) return { courseId: uxId, answer: interviewAnswer };
  if (hasCourse(spanishId) && /airport|bandara|pronunciation|pelafalan/.test(text)) return { courseId: spanishId, answer: airportAnswer };
  if (/certificate|sertifikat/.test(text)) return { answer: {
    intro: 'Finish all lessons in an eligible course to earn its completion certificate.',
    points: ['Open Certificates to see which certificates are earned and which courses are still in progress.', 'Open an earned certificate to download it or copy its verification link.'],
    primary: { label: 'Open Certificates', to: '/certificates' },
  } };
  if (/weekly|week|minggu|learning goal/.test(text) && /plan|study|learning|goal|belajar|target/.test(text) && !/deadline|due|tenggat/.test(text)) {
    const hours = Number(text.match(/\b(\d{1,2})\s*(?:hours?|jam)\b/)?.[1]);
    return { answer: planTime(hours > 0 ? hours * 60 : input.weeklyGoal, input.dailyGoal) };
  }
  if (/learn first|compare data and design|belajar apa/.test(text)) {
    const options = [...input.courses, ...input.saved].filter(({ category }) => category === 'Data' || category === 'Design');
    return { answer: {
      intro: 'Choose Data if you want to explore numbers and explain trends. Choose Design if you want to learn how people use a product and where they get stuck.',
      points: options.length ? options.map(({ title, category }) => `${title} · ${category}`) : ['Start with a short beginner course on the path you want to practise.'],
      primary: catalogLink,
    } };
  }
  if (/deadline|due|tenggat|jadwal/.test(text)) {
    const due = assignments.filter((item) => hasCourse(item.courseId) && (!course || item.courseId === course.id) && item.due >= demoNow.getTime() &&
      (!item.listFrom || item.listFrom <= demoNow.getTime()) && (input.assignmentState[item.id] ?? item.seed).status === 'draft').sort((a, b) => a.due - b.due).slice(0, 3);
    return { courseId: course?.id, answer: {
      intro: due.length ? 'These unfinished assignments are due next:' : 'There are no upcoming draft assignments in this scope.',
      points: due.map((item) => `${item.title} · ${dueDay(item.due)} at ${clock(item.due)}`),
      sources: due.map((item) => ({ ...assignmentLink(item), label: item.title })),
      primary: { label: 'Open Assignments', to: '/assignments' },
    } };
  }

  const lesson = text.match(/\b(?:lesson|pelajaran|modul)\s*(\d+)\b/);
  const detail = course ? getCourseDetail(course.id, input.courses) : null;
  const content = detail && lesson ? getLessonContent(detail, Number(lesson[1])) : null;
  if (course && content) {
    const link = lessonLink(course.id, content.lesson.number, content.lesson.title);
    return { courseId: course.id, answer: {
      intro: content.description,
      points: content.keyPoints.map(({ text }) => text),
      sources: [link],
      primary: { ...link, label: `Open lesson ${content.lesson.number}`, icon: 'msgCourse' },
    } };
  }
  if (input.attachmentText) {
    const words = text.split(/\W+/).filter((word) => word.length > 3);
    const lines = input.attachmentText.trim().split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const related = lines.filter((line) => words.some((word) => lower(line).includes(word)));
    return { courseId: course?.id, answer: {
      intro: related.length ? `These lines from ${input.attachmentName} match your question:` : `Here is the start of the notes you attached in ${input.attachmentName}:`,
      points: (related.length ? related : lines).slice(0, 3).map((line) => line.slice(0, 280)),
    } };
  }
  if (course || input.scope) {
    return { courseId: course?.id ?? input.scope, answer: {
      intro: course ? `I can help with ${course.title}. Try a lesson number, an assignment title, or a specific topic from the course.`
        : `This course is outside your enrolled study material. I can help you compare learning paths or plan your weekly goal.`,
      primary: course ? { label: 'Open course', to: `/courses/${course.id}`, icon: 'msgCourse' } : catalogLink,
    } };
  }

  return { answer: {
    intro: input.attachmentName
      ? `I attached ${input.attachmentName}. This demo can read plain-text notes. Paste the relevant excerpt and ask a specific question.`
      : 'Ask about a course, lesson number, or assignment title so I can find the relevant study material.',
    actions: [
      { label: input.courses.length ? 'See upcoming deadlines' : aiSuggestions.recommend, prompt: input.courses.length ? 'What are my upcoming deadlines?' : aiSuggestions.recommend },
      { label: aiSuggestions.certificates, prompt: aiSuggestions.certificates },
    ],
  } };
}

