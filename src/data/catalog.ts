import { images } from '../lib/assets';
import { enrolledCourses, savedCourses, type CourseCategory, type EnrolledCourse } from './courses';
import type { CourseSection } from './courseDetail';

export const catalogCategories: CourseCategory[] = ['Engineering', 'Data', 'Design', 'Business', 'Marketing', 'Languages'];
export const categoryName = (category: CourseCategory) => category === 'Languages' ? 'Language' : category;
export const catalogLevels = ['Beginner', 'Intermediate', 'Advanced'] as const;
export type CourseLevel = (typeof catalogLevels)[number];

export type CatalogLesson = { title: string; seconds: number; type: 'video' | 'quiz' | 'project'; questions?: number };
type CatalogUnit = { title: string; minutes: number; lessons: CatalogLesson[] };
type Review = { name: string; date: string; text: string; rating: number };
export type CatalogCourse = {
  id: string;
  title: string;
  category: CourseCategory;
  level: CourseLevel;
  cover?: string;
  price: number;
  rating: number;
  reviewCount: number;
  learners: number;
  instructor: string;
  instructorRole: string;
  instructorCourses: number;
  minutes: number;
  lessonCount: number;
  updated: string;
  description: string;
  outcomes: string[];
  units?: CatalogUnit[];
  reviews?: Review[];
  projectLabel?: string;
  badge?: string;
};

const video = (title: string, minutes: number, seconds = 0): CatalogLesson => ({ title, seconds: minutes * 60 + seconds, type: 'video' });
const quiz = (title: string, minutes: number, questions: number): CatalogLesson => ({ title: `Quiz: ${title}`, seconds: minutes * 60, type: 'quiz', questions });
const project = (title: string, minutes: number): CatalogLesson => ({ title, seconds: minutes * 60, type: 'project' });

const pythonUnits: CatalogUnit[] = [
  { title: 'Getting started with Python', minutes: 100, lessons: [
    video('Welcome and course map', 4, 20), video('Setting up Jupyter', 12, 5), video('Python basics for analysts', 24, 30),
    video('Working with files', 28, 15), quiz('Python warm-up', 10, 8),
  ] },
  { title: 'Data wrangling with pandas', minutes: 185, lessons: [
    video('Read CSV and Excel data', 20), video('Select rows and columns', 26), video('Clean dates and missing values', 30),
    video('Group and summarize data', 34), video('Join multiple tables', 32), video('Reshape for reporting', 29), quiz('Data wrangling check', 14, 8),
  ] },
  { title: 'Visualizing data', minutes: 155, lessons: [
    video('Choose a chart for the question', 22), video('Plot with Matplotlib', 30), video('Format dates and labels', 28),
    video('Compare categories', 26), project('Build an exploratory notebook', 35), quiz('Visualization check', 14, 7),
  ] },
  { title: 'Final project: weekly sales report', minutes: 110, lessons: [
    video('Plan your weekly report', 20), video('Automate the data pipeline', 30), project('Publish your weekly sales report', 45), quiz('Final review', 15, 10),
  ] },
];

const storytellingUnits: CatalogUnit[] = [
  { title: 'Find the story', minutes: 95, lessons: [
    video('Why stories beat dashboards', 5, 40), video('Know your audience', 9, 15), video('One chart, one message', 18, 20),
    video('Finding the insight', 22, 5), quiz('Spot the message', 8, 6),
  ] },
  { title: 'Design the chart', minutes: 110, lessons: [
    video('Choose the right chart', 24), video('Cut the clutter', 26), video('Use color to guide attention', 25),
    video('Write titles with a point of view', 25), quiz('Chart design check', 10, 6),
  ] },
  { title: 'Present it', minutes: 85, lessons: [
    video('Structure a five-minute presentation', 20), video('Prepare for audience questions', 20),
    project('Present your own data story', 35), quiz('Storytelling review', 10, 6),
  ] },
];

const seed = (id: string, title: string, category: CourseCategory, level: CourseLevel, price: number, minutes: number, lessonCount: number,
  rating: number, instructor: string, cover?: string): CatalogCourse => ({
  id, title, category, level, price, minutes, lessonCount, rating, instructor, cover,
  reviewCount: 180, learners: 680, instructorRole: `${categoryName(category)} Instructor`, instructorCourses: 3, updated: 'Oct 2026',
  description: `Build confidence in ${title.toLowerCase()} through demonstrations, short exercises and a practical project you can revisit at your own pace.`,
  outcomes: ['Identify the core concepts and when to use them', 'Set up a practice workspace and work through an example',
    'Apply a step-by-step workflow to a new problem', 'Recognize common errors and fix them',
    'Check your understanding with short exercises', 'Complete a project you can share'],
});

const storytelling: CatalogCourse = {
  ...seed('storytelling-with-data', 'Storytelling with Data', 'Data', 'Beginner', 0, 290, 14, 4.8, 'Dr. Rina Putri', images.catalogStorytelling),
  reviewCount: 860, learners: 2180, instructorRole: 'Data Visualization Lead', instructorCourses: 3, updated: 'Sep 2026', badge: 'Free',
  description: 'Turn charts into a story your team remembers. Pick one clear message, cut the clutter, and present it with confidence.',
  outcomes: ['Find the one message your data supports', 'Choose a chart that matches the message', 'Remove clutter so the point stands out',
    'Use color and labels to guide attention', 'Write chart titles that say what it means', 'Structure a 5-minute data presentation'],
  units: storytellingUnits, projectLabel: '1 hands-on project: your own data story',
  reviews: [
    { name: 'Dinda Pratiwi', date: '2 weeks ago', rating: 5, text: 'Short lessons, and the before/after examples are easy to use at work.' },
    { name: 'Kevin Hartono', date: '1 month ago', rating: 4, text: 'I used the five-minute structure the same week. It helped me make a much clearer case for my recommendation.' },
  ],
};

const python: CatalogCourse = {
  ...seed('python-for-data-analysis', 'Python for Data Analysis', 'Engineering', 'Intermediate', 249_000, 550, 22, 4.8, 'Maya Lestari', images.catalogPython),
  reviewCount: 1240, learners: 3412, instructorRole: 'Data Engineer', instructorCourses: 6, badge: 'Bestseller',
  description: 'Clean, analyze and visualize real datasets with pandas, NumPy and Matplotlib. Built for analysts who already know basic SQL.',
  outcomes: ['Load and clean messy CSV and Excel data', 'Reshape, group and join tables with pandas',
    'Handle dates, missing values and outliers', 'Build clear charts with Matplotlib', 'Automate a weekly report from raw data',
    'Present findings in a short data story'],
  units: pythonUnits, projectLabel: '2 hands-on projects with real datasets',
  reviews: [
    { name: 'Dinda Pratiwi', date: '2 weeks ago', rating: 5, text: 'Clear explanations and the projects use real data. The pandas section alone saved me hours at work.' },
    { name: 'Kevin Hartono', date: '1 month ago', rating: 4, text: 'Good pace for someone who knows SQL already. I wish the final project had one more dataset to practice with.' },
  ],
};

const featured: CatalogCourse[] = [
  storytelling,
  seed('advanced-sql-queries', 'Advanced SQL Queries', 'Engineering', 'Intermediate', 199_000, 435, 20, 4.7, 'Maya Lestari', images.catalogAdvancedSql),
  python,
  seed('data-visualization-tableau', 'Data Visualization with Tableau', 'Data', 'Beginner', 299_000, 380, 24, 4.8, 'Dr. Rina Putri', images.catalogTableau),
  seed('python-for-beginners', 'Python for Beginners', 'Engineering', 'Beginner', 0, 300, 18, 4.9, 'Maya Lestari', images.catalogPythonBeginners),
  seed('ux-research-fundamentals', 'UX Research Fundamentals', 'Design', 'Beginner', 349_000, 485, 18, 4.9, 'Adi Nugraha', images.catalogUxResearch),
  seed('product-management-101', 'Product Management 101', 'Business', 'Beginner', 199_000, 340, 15, 4.7, 'Sari Dewi', images.catalogProductManagement),
  seed('public-speaking-essentials', 'Public Speaking Essentials', 'Business', 'Beginner', 149_000, 200, 10, 4.6, 'Budi Santoso'),
  seed('figma-for-beginners', 'Figma for Beginners', 'Design', 'Beginner', 0, 250, 12, 4.8, 'Adi Nugraha'),
];

const existing = enrolledCourses.filter((course) => !featured.some(({ id }) => id === course.id)).map((course) =>
  seed(course.id, course.title, course.category, 'Beginner', course.id === 'sql-for-analysts' ? 179_000 : 0,
    course.lessons * 18, course.lessons, 4.7, course.instructor, course.cover));

const moreTitles: Record<CourseCategory, string> = {
  Engineering: 'JavaScript Foundations|React Components and State|TypeScript for JavaScript Developers|HTML and CSS from Scratch|Accessible Frontend Development|Practical Node.js|REST API Design|Git for Teams|Linux Command Line|Docker Foundations|Kubernetes Essentials|Cloud Computing Basics|Testing React Applications|Web Performance Essentials|Continuous Integration Workflows|Python Automation|Django for Beginners|Working with PostgreSQL|Database Design Patterns|Build a Flask API|Async Programming in Python|Java Fundamentals|Go for Web Services|Introduction to Rust|Swift App Development|Kotlin for Android|Practical GraphQL|Web Accessibility Audits|Software Architecture Basics',
  Data: 'Excel for Analysts|Google Sheets Formulas|Data Literacy Essentials|Statistics for Decision Making|Exploratory Data Analysis|Data Cleaning Workshop|Building KPI Dashboards|Power BI for Beginners|Tableau Calculations|Looker Studio Reports|Data Modeling Basics|Forecasting with Time Series|Practical A/B Testing|Survey Data Analysis|Business Metrics Fundamentals|Working with Large Datasets|Data Quality Checks|Machine Learning Foundations|Customer Segmentation|Data Pipelines for Analysts|Geospatial Data Basics|Public Data Research|Financial Data Analysis|Interpreting Experiments|Data Governance Basics',
  Design: 'Interaction Design Basics|Design Systems Foundations|Typography for Interfaces|Color and Contrast|Wireframing with Figma|Advanced Figma Prototyping|User Interview Methods|Usability Testing Workshop|Accessibility for Designers|Designing Mobile Interfaces|Information Architecture|Service Design Foundations|Visual Design Principles|Design Critique Workshop|Designing Forms and Flows|Portfolio Case Studies|Illustration for Products|UX Writing Essentials|Responsive Interface Design',
  Business: 'Project Planning Essentials|Negotiation Fundamentals|Giving Effective Feedback|Financial Literacy at Work|Operations Management|Startup Validation|Facilitating Workshops|Stakeholder Management|Business Model Design|Writing Business Cases|Managing Remote Teams|Strategic Decision Making|Product Roadmapping|Accounting Fundamentals|Managing Workplace Conflict',
  Marketing: 'Content Marketing Foundations|Social Media Planning|Search Engine Optimization|Email Campaign Design|Digital Advertising Basics|Brand Strategy|Marketing Analytics|Writing Landing Pages|Customer Journey Mapping|Product Launch Planning|Introduction to Growth Marketing|Community Management|Measuring Campaign Performance|Market Research Basics|Storytelling for Brands|E-commerce Marketing',
  Languages: 'English for Presentations|Business English Essentials|Conversational Japanese|French for Travelers|German A1 Foundations|Indonesian for Beginners|Mandarin Pronunciation|English Interview Practice|Spanish Conversation Practice|Korean Hangul Basics|Arabic for Beginners',
};
const instructors: Record<CourseCategory, string> = { Engineering: 'Maya Lestari', Data: 'Dr. Rina Putri', Design: 'Adi Nugraha',
  Business: 'Sari Dewi', Marketing: 'Budi Santoso', Languages: 'Elena Garcia' };
const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
const moreCourses = catalogCategories.flatMap((category) => moreTitles[category].split('|').map((title, index) => ({
  ...seed(slug(title), title, category, catalogLevels[index % catalogLevels.length], [0, 149_000, 199_000, 249_000][index % 4],
    150 + (index % 10) * 60, 10 + (index % 9), [4.6, 4.7, 4.8, 4.9, 4.5][index % 5], instructors[category]),
  learners: 120 + index * 18, reviewCount: 32 + index * 6,
})));

export const catalogCourses = [...featured, ...existing, ...moreCourses];
export const findCatalogCourse = (id: string) => catalogCourses.find((course) => course.id === id);

export function catalogUnits(course: CatalogCourse): CatalogUnit[] {
  if (course.units) return course.units;
  const firstCount = Math.ceil(course.lessonCount / 2);
  const minutes = Math.floor(course.minutes / course.lessonCount);
  const practiceTopics = ['Review a worked example', 'Set up a practice workspace', 'Work through the core workflow', 'Practice with a new example',
    'Check your work against the criteria', 'Refine a first draft', 'Apply feedback to your project', 'Plan an independent follow-up'];
  const lessons = Array.from({ length: course.lessonCount }, (_, index) => {
    if (index === 0) return video('Welcome and course map', 5);
    if (index === 1) return video(`Getting started with ${course.title}`, minutes);
    if (index === course.lessonCount - 1) return project('Complete the course project', minutes);
    if (index === firstCount - 1) return quiz('Core concepts', 10, 6);
    return video(practiceTopics[(index - 2) % practiceTopics.length], minutes);
  });
  const firstMinutes = Math.floor(course.minutes / 2);
  return [{ title: 'Fundamentals', minutes: firstMinutes, lessons: lessons.slice(0, firstCount) },
    { title: 'Practice and project', minutes: course.minutes - firstMinutes, lessons: lessons.slice(firstCount) }];
}

export function catalogLessonSections(course: CatalogCourse): CourseSection[] {
  let number = 0;
  return catalogUnits(course).map((unit, index) => ({
    title: `Section ${index + 1}: ${unit.title}`,
    lessons: unit.lessons.map((lesson) => ({
      number: ++number, title: lesson.title, minutes: Math.max(1, Math.round(lesson.seconds / 60)),
      type: 'video',
      note: lesson.type === 'project' ? 'Project walkthrough' : lesson.type === 'quiz' ? 'Practice walkthrough' : undefined,
    })),
  }));
}

export function catalogEnrollment(course: CatalogCourse, enrolledAt: number): EnrolledCourse {
  const saved = savedCourses.find(({ id }) => id === course.id);
  return {
    id: course.id, title: course.title, instructor: course.instructor, category: course.category, lessons: course.lessonCount,
    progress: 0, cover: course.cover ?? saved?.cover ?? images.catalogStorytelling, lastOpened: new Date(enrolledAt),
  };
}

export const formatCatalogDuration = (minutes: number) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
