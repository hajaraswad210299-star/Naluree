import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, Modal } from '../../components/ui';
import { continueLearning as c, courseOutline } from '../../data/dashboard';

/** Continue Card — the dark "resume where you left off" hero with the lime streak footer. */
export function ContinueLearningCard() {
  const navigate = useNavigate();
  const [outlineOpen, setOutlineOpen] = useState(false);
  const lessonUrl = `/courses/${c.courseId}/lessons/${c.currentLesson + 1}`;
  const minutesToGo = Math.max(c.dailyTargetMinutes - c.todayMinutes, 0);

  return (
    <section className="continue" aria-labelledby="continue-title">
      <div className="continue__card">
        <div className="continue__left">
          <div className="continue__status">
            <span className="continue__status-item">
              <Icon name="statusDot" size={8} />
              <span className="t-body-sm">
                In progress · Lesson {c.currentLesson} of {c.totalLessons}
              </span>
            </span>
            <span className="continue__status-item continue__status-item--time">
              <Icon name="time" />
              <span className="t-body-sm">{c.timeLeft}</span>
            </span>
          </div>

          <div className="continue__course">
            <h2 id="continue-title" className="t-h3 continue__title truncate">
              {c.title}
            </h2>
            <p className="t-body continue__next truncate">
              Next: {c.nextLessonTitle} · {c.instructor}
            </p>
          </div>

          <div className="continue__progress">
            <div
              className="continue__bar"
              role="progressbar"
              aria-valuenow={c.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Course progress"
            >
              <div className="continue__fill" style={{ width: `${c.progress}%` }} />
            </div>
            <span className="t-label continue__pct">{c.progress}%</span>
          </div>

          <div className="continue__actions">
            <button className="dark-btn dark-btn--strong" onClick={() => navigate(lessonUrl)}>
              <Icon name="playCircle" size={18} />
              <span className="t-label">Resume lesson</span>
            </button>
            <button className="dark-btn" onClick={() => setOutlineOpen(true)}>
              <Icon name="listCheck" size={18} />
              <span className="t-label">Course outline</span>
            </button>
          </div>
        </div>

        <button className="continue__media" onClick={() => navigate(lessonUrl)} aria-label="Play next lesson">
          <img src={c.media} alt="" />
          <span className="continue__pill">
            <Icon name="playCircleFill" size={14} />
            <span className="t-label-sm">Up next · {c.nextLessonMinutes} min</span>
          </span>
        </button>
      </div>

      <p className="continue__footer">
        <Icon name="flashlight" />
        <span className="t-label">
          {c.streakDays}-day learning streak.{' '}
          {minutesToGo > 0
            ? `${c.dailyTargetMinutes} minutes today keeps it going.`
            : 'Daily target reached — nice work!'}
        </span>
      </p>

      <Modal open={outlineOpen} onClose={() => setOutlineOpen(false)} title="Course outline" width={520}>
        <div className="outline">
          <div className="outline__summary">
            <span className="t-label c-primary">{c.title}</span>
            <span className="t-caption c-tertiary">
              {c.currentLesson} of {c.totalLessons} lessons done · {c.timeLeft}
            </span>
          </div>
          <ol className="outline__list">
            {courseOutline.map((lesson, i) => {
              const n = i + 1;
              const state = n <= c.currentLesson ? 'done' : n === c.currentLesson + 1 ? 'next' : 'todo';
              return (
                <li key={lesson.title}>
                  <button
                    className={`outline__item outline__item--${state}`}
                    onClick={() => {
                      setOutlineOpen(false);
                      navigate(`/courses/${c.courseId}/lessons/${n}`);
                    }}
                  >
                    <span className="outline__num t-label-sm">{state === 'done' ? '✓' : n}</span>
                    <span className="t-body truncate outline__name">{lesson.title}</span>
                    {state === 'next' && <span className="outline__tag t-caption">Up next</span>}
                    <span className="t-caption c-tertiary">{lesson.minutes} min</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </Modal>
    </section>
  );
}
