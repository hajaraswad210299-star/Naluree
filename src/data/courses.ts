import { images } from '../lib/assets';

export type CourseCategory = 'Data' | 'Business' | 'Design' | 'Languages' | 'Engineering' | 'Marketing';
export const categories: CourseCategory[] = ['Data', 'Business', 'Design', 'Languages'];

export type EnrolledCourse = {
  id: string;
  title: string;
  instructor: string;
  lessons: number;
  category: CourseCategory;
  progress: number; // 0–100
  lastOpened: Date;
  cover: string;
  completedOn?: Date;
};

export type SavedCourse = {
  id: string;
  title: string;
  category: CourseCategory;
  savedAt: Date;
  cover: string | null; // null renders the illustrated placeholder
};

const d = (month: number, day: number, h = 9, m = 0) => new Date(2026, month - 1, day, h, m);

export const enrolledCourses: EnrolledCourse[] = [
  {
    id: 'data-visualization-tableau',
    title: 'Data Visualization with Tableau',
    instructor: 'Dr. Rina Putri',
    lessons: 24,
    category: 'Data',
    progress: 75,
    lastOpened: d(10, 23, 8, 40),
    cover: images.continueMedia,
  },
  {
    id: 'business-writing-essentials',
    title: 'Business Writing Essentials',
    instructor: 'Budi Santoso',
    lessons: 12,
    category: 'Business',
    progress: 50,
    lastOpened: d(10, 22, 18, 22),
    cover: images.courseBusinessWriting,
  },
  {
    id: 'spanish-for-travelers',
    title: 'Spanish for Travelers',
    instructor: 'Elena Garcia',
    lessons: 16,
    category: 'Languages',
    progress: 90,
    lastOpened: d(10, 20, 20, 5),
    cover: images.courseSpanish,
  },
  {
    id: 'sql-for-analysts',
    title: 'SQL for Analysts',
    instructor: 'Maya Lestari',
    lessons: 21,
    category: 'Data',
    progress: 35,
    lastOpened: d(10, 18, 19, 30),
    cover: images.courseSql,
  },
  {
    id: 'leadership-basics',
    title: 'Leadership Basics',
    instructor: 'Sari Dewi',
    lessons: 14,
    category: 'Business',
    progress: 14,
    lastOpened: d(10, 12, 7, 50),
    cover: images.courseLeadership,
  },
  {
    id: 'ux-research-fundamentals',
    title: 'UX Research Fundamentals',
    instructor: 'Adi Nugraha',
    lessons: 18,
    category: 'Design',
    progress: 100,
    lastOpened: d(10, 15, 16, 10),
    completedOn: d(10, 15, 16, 10),
    cover: images.courseUxResearch,
  },
];

export const savedCourses: SavedCourse[] = [
  { id: 'python-for-beginners', title: 'Python for Beginners', category: 'Data', savedAt: d(10, 20, 14, 5), cover: images.savedPythonBeginners },
  { id: 'product-management-101', title: 'Product Management 101', category: 'Business', savedAt: d(10, 17, 9, 12), cover: images.savedProductManagement },
  { id: 'public-speaking-essentials', title: 'Public Speaking Essentials', category: 'Business', savedAt: d(10, 9, 19, 48), cover: null },
];

export const weeklyGoal = {
  minutesDone: 200,
  minutesGoal: 300,
  rangeLabel: 'Mon – Sun, Oct 19 – 25',
  daysLeft: 2,
  lastActivity: 'Today at 08:40',
};
