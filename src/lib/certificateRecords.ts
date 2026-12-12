import { assignments } from '../data/assignments';
import { certificateDetails, type Certificate } from '../data/certificates';
import { getCourseDetail } from '../data/courseDetail';
import { enrolledCourses } from '../data/courses';
import { demoNow } from '../data/dashboard';
import { enrolledCoursesOf, settingsOf, useProgressState, withProgress } from './progressStore';

export function earnedCertificatesOf(state: ReturnType<typeof useProgressState>): Certificate[] {
  const settings = settingsOf(state);
  if (settings.security.deleted) return [];
  const ids = [...new Set([...enrolledCoursesOf(state).map(({ id }) => id), ...Object.keys(state.completed)])];
  const accessible = enrolledCoursesOf({ ...state, enrollment: ids });
  const current = accessible.map((course) => withProgress(getCourseDetail(course.id, accessible)!, state).course);
  const courses = [...new Map([...enrolledCourses, ...current].map((course) => [course.id, course])).values()];
  return courses.flatMap((course): Certificate[] => {
    const project = assignments.find((assignment) => assignment.courseId === course.id && (state.assignments[assignment.id] ?? assignment.seed).grade?.certificate);
    const grade = project && (state.assignments[project.id] ?? project.seed).grade;
    if (!grade?.certificate && course.progress < 100) return [];
    const lastLesson = state.lessonActivity[`${course.id}/${course.lessons}`];
    return [{
      id: grade?.certificate?.id ?? course.id,
      recipient: settings.profile.fullName,
      course,
      issued: grade?.certificate ? new Date(grade.certificate.completedAt) : course.completedOn ?? new Date(lastLesson?.at ?? demoNow),
      project: project && grade ? `${grade.scores.reduce((sum, score) => sum + score, 0)}/${project.points}` : undefined,
      quizAverage: certificateDetails[course.id]?.quizAverage,
      skills: certificateDetails[course.id]?.skills ?? [],
    }];
  }).sort((a, b) => b.issued.getTime() - a.issued.getTime());
}
