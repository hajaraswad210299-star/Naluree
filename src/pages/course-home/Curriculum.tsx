import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/ui';
import type { CourseDetail, Lesson, LessonType } from '../../data/courseDetail';
import { formatMinutes } from '../../lib/format';
import type { IconName } from '../../lib/assets';
import { isLessonDone, useProgressState } from '../../lib/progressStore';

const typeIcon: Record<LessonType, IconName> = { video: 'typeVideo', quiz: 'typeQuiz', assignment: 'typeAssignment' };
const typeLabel: Record<LessonType, string> = { video: 'Video', quiz: 'Quiz', assignment: 'Assignment' };

function lessonMeta(lesson: Lesson, state: 'done' | 'current' | 'upcoming', active: boolean) {
  const parts = [typeLabel[lesson.type]];
  if (lesson.type === 'quiz' && lesson.note && state === 'done') parts.push(lesson.note);
  else if (lesson.type === 'assignment' && lesson.note) parts.push(lesson.note);
  else parts.push(`${lesson.minutes} min`);
  if (active) parts.push(lesson.type === 'video' ? 'now playing' : 'open');
  return parts.join(' · ');
}

/**
 * Course / Curriculum — header with overall progress, then collapsible sections of lesson items.
 * `activeLesson` is the lesson on screen (the player); it defaults to the next lesson to take.
 */
export function Curriculum({ detail, activeLesson }: { detail: CourseDetail; activeLesson?: number }) {
  const navigate = useNavigate();
  const { course, sections, completedLessons } = detail;
  const progress = useProgressState();
  const doneIn = (lessons: Lesson[]) => lessons.filter(({ number }) => isLessonDone(detail, progress, number)).length;
  const finished = sections.reduce((count, section) => count + doneIn(section.lessons), 0);
  const current = completedLessons + 1;
  const active = activeLesson ?? current;
  const total = sections.reduce((n, s) => n + s.lessons.length, 0);
  const [open, setOpen] = useState<Set<number>>(() => {
    const i = sections.findIndex((s) => s.lessons.some((l) => l.number === active));
    return new Set([i === -1 ? sections.length - 1 : i]);
  });
  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  // Moving to another lesson opens its section.
  useEffect(() => {
    const i = sections.findIndex((s) => s.lessons.some((l) => l.number === active));
    if (i !== -1) setOpen((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
  }, [active, sections]);

  return (
    <section className="curriculum" aria-labelledby="curriculum-title">
      <header className="curriculum__header">
        <div className="curriculum__title-row">
          <h2 id="curriculum-title" className="t-h5 c-primary">
            Course content
          </h2>
          <span className="t-caption c-secondary">
            {finished} of {total} lessons
          </span>
        </div>
        <div className="bar bar--6" role="progressbar" aria-valuenow={Math.round((finished / total) * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="bar__fill" style={{ width: `${(finished / total) * 100}%` }} />
        </div>
      </header>

      {sections.map((section, i) => {
        const done = doneIn(section.lessons);
        const minutes = section.lessons.reduce((m, l) => m + l.minutes, 0);
        const isOpen = open.has(i);
        const meta =
          done === section.lessons.length
            ? `${done} of ${done} lessons · completed`
            : `${done} of ${section.lessons.length} lessons · ${formatMinutes(minutes)}`;
        return (
          <div key={section.title} className="curriculum__section">
            <div className="divider" />
            <button
              className="section-header"
              aria-expanded={isOpen}
              aria-controls={`section-${i}`}
              onClick={() => toggle(i)}
            >
              <span className="section-header__info">
                <span className="t-label c-primary truncate">{section.title}</span>
                <span className="t-caption c-tertiary">{meta}</span>
              </span>
              <Icon name={isOpen ? 'chevronUpSection' : 'chevronDownSection'} />
            </button>
            {isOpen && (
              <ul id={`section-${i}`} className="lesson-list">
                {section.lessons.map((lesson) => {
                  const isActive = lesson.number === active;
                  const state =
                    isLessonDone(detail, progress, lesson.number) ? 'done' : isActive ? 'current' : 'upcoming';
                  return (
                    <li key={lesson.number}>
                      <button
                        className={`lesson-item lesson-item--${state} ${isActive ? 'is-active' : ''}`}
                        aria-current={isActive ? 'step' : undefined}
                        onClick={() => navigate(`/courses/${course.id}/lessons/${lesson.number}`)}
                      >
                        <Icon
                          name={state === 'done' ? 'lessonDone' : state === 'current' ? 'lessonCurrent' : 'lessonUpcoming'}
                          size={20}
                        />
                        <span className="lesson-item__info">
                          <span className="t-label c-primary truncate">
                            {lesson.number}. {lesson.title}
                          </span>
                          <span className="lesson-item__meta">
                            <Icon name={typeIcon[lesson.type]} size={12} />
                            <span className="t-caption c-tertiary truncate">{lessonMeta(lesson, state, isActive)}</span>
                          </span>
                        </span>
                        <span className="sr-only">{state === 'done' ? 'Completed' : state === 'current' ? 'Current lesson' : 'Not started'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}
