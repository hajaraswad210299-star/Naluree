import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon, LayeredCard, Modal } from '../../components/ui';
import { formatClock, getCourseDetail } from '../../data/courseDetail';
import { demoNow } from '../../data/dashboard';
import { getQuiz, seedAttempts, seedResults, type QuizAttempt, type QuizDef, type QuizResult } from '../../data/quizzes';
import { progressActions, useCourseProgress, useProgressState } from '../../lib/progressStore';
import './quiz.css';

export const quizKey = (courseId: string, lesson: number) => `${courseId}/${lesson}`;

/** Submitted attempts for a quiz: stored ones, or the seeded history from the mock data. */
export function useQuizResults(key: string): QuizResult[] {
  const s = useProgressState();
  return s.quizResults[key] ?? (seedResults[key] ? [seedResults[key]] : []);
}

export function QuizNotFound({ courseId, lesson }: { courseId: string; lesson: number }) {
  return (
    <PageFrame topBar={<TopBar crumbs={[{ label: 'Courses', to: '/courses' }, { label: 'Quiz not found' }]} />}>
      <div className="quiz-page">
        <div className="panel-empty panel-empty--page">
          <p className="t-h5 c-primary">This quiz is not available</p>
          <p className="t-body-sm c-tertiary">The lesson has no quiz, or the link is out of date.</p>
          <Link to={`/courses/${courseId}/lessons/${lesson}`} className="btn t-button">
            Back to the lesson
          </Link>
        </div>
      </div>
    </PageFrame>
  );
}

export function QuizPage() {
  const { courseId = '', lessonNumber = '' } = useParams();
  const n = Number(lessonNumber);
  const detail = useCourseProgress(getCourseDetail(courseId));
  const quiz = getQuiz(courseId, n);
  const key = quizKey(courseId, n);
  const store = useProgressState();
  const results = useQuizResults(key);
  if (!detail || !quiz) return <QuizNotFound courseId={courseId} lesson={n} />;

  const stored = store.quizAttempts[key];
  // `undefined` = never touched here, so the design's seeded attempt applies; `null` = last attempt was submitted.
  const existing = stored === undefined ? seedAttempts[key] : stored;
  if (!existing && results.length >= quiz.maxAttempts) return <Navigate to="result" replace />;

  return <QuizRunner key={key} quiz={quiz} courseTitle={detail.course.title} storeKey={key} initial={existing} results={results} />;
}

const freshAttempt = (quiz: QuizDef): QuizAttempt => ({
  answers: Array(quiz.questions.length).fill(null),
  flagged: [],
  current: 0,
  remainingSec: quiz.limitSec,
  startedAt: demoNow.getTime(),
});

function QuizRunner({
  quiz,
  courseTitle,
  storeKey,
  initial,
  results,
}: {
  quiz: QuizDef;
  courseTitle: string;
  storeKey: string;
  initial: QuizAttempt | null | undefined;
  results: QuizResult[];
}) {
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState<QuizAttempt>(() => initial ?? freshAttempt(quiz));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const submitted = useRef(false);
  const total = quiz.questions.length;
  const { answers, flagged, current, remainingSec } = attempt;
  const question = quiz.questions[current];
  const answeredCount = answers.filter((a) => a !== null).length;
  const isFlagged = flagged.includes(current);

  // Answers save as you go; the clock is saved every 5 seconds.
  useEffect(() => {
    if (!submitted.current) progressActions.saveAttempt(storeKey, attempt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, flagged, current, storeKey, Math.floor(remainingSec / 5)]);

  const submit = useCallback(
    (a: QuizAttempt) => {
      if (submitted.current) return;
      submitted.current = true;
      const correct = a.answers.filter((ans, i) => ans === quiz.questions[i].correct).length;
      const score = Math.round((correct / total) * 100);
      progressActions.addResult(
        storeKey,
        {
          answers: a.answers,
          correct,
          total,
          score,
          timeSec: quiz.limitSec - a.remainingSec,
          submittedAt: demoNow.getTime(),
          attemptsUsed: results.length + 1,
        },
        results,
      );
      if (score >= quiz.passMark) progressActions.completeLesson(quiz.courseId, quiz.lesson);
      navigate(`/courses/${quiz.courseId}/lessons/${quiz.lesson}/quiz/result`, { replace: true });
    },
    [quiz, total, storeKey, results, navigate],
  );

  // Countdown; the quiz submits itself at 00:00.
  useEffect(() => {
    const id = window.setInterval(() => {
      setAttempt((a) => (a.remainingSec > 0 ? { ...a, remainingSec: a.remainingSec - 1 } : a));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (remainingSec <= 0) submit(attempt);
  }, [remainingSec, attempt, submit]);

  const choose = (i: number) =>
    setAttempt((a) => ({ ...a, answers: a.answers.map((x, j) => (j === a.current ? i : x)) }));
  const go = (i: number) => setAttempt((a) => ({ ...a, current: Math.max(0, Math.min(total - 1, i)) }));
  const toggleFlag = () =>
    setAttempt((a) => ({
      ...a,
      flagged: a.flagged.includes(a.current) ? a.flagged.filter((f) => f !== a.current) : [...a.flagged, a.current],
    }));

  // Keyboard: 1–4 or A–D pick an answer, arrows move between questions.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirmOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t instanceof Element && t.closest('input, textarea, [contenteditable]')) return;
      const k = e.key.toLowerCase();
      const idx = '1234'.indexOf(k) !== -1 ? '1234'.indexOf(k) : 'abcd'.indexOf(k);
      if (idx !== -1 && idx < question.options.length) choose(idx);
      else if (k === 'arrowright') go(current + 1);
      else if (k === 'arrowleft') go(current - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const unanswered = total - answeredCount;
  const isLast = current === total - 1;
  const lowTime = remainingSec <= 60;

  return (
    <PageFrame
      topBar={
        <TopBar
          crumbs={[
            { label: 'Courses', to: '/courses' },
            { label: courseTitle, to: `/courses/${quiz.courseId}` },
            { label: `Quiz: ${quiz.title}` },
          ]}
        />
      }
    >
      <div className="quiz-page">
        <header className="quiz-header">
          <h1 className="t-h3 c-primary">Quiz: {quiz.title}</h1>
          <p className="t-body-sm c-secondary">
            Lesson {quiz.lesson} · {total} questions · pass mark {quiz.passMark}% · best of {quiz.maxAttempts} attempts counts
          </p>
        </header>

        <div className="quiz-layout">
          <section className="question-card" aria-labelledby="question-prompt">
            <div className="question-card__head">
              <p className="t-label c-link">
                Question {current + 1} of {total}
              </p>
              <span className="question-card__kind t-caption">Single choice · 1 point</span>
            </div>
            <div className="question-card__progress" aria-hidden>
              <div style={{ width: `${(current / total) * 100}%` }} />
            </div>
            <h2 id="question-prompt" className="t-h4 c-primary">
              {question.prompt}
            </h2>
            <div className="quiz-options" role="radiogroup" aria-labelledby="question-prompt">
              {question.options.map((opt, i) => {
                const selected = answers[current] === i;
                return (
                  <button
                    key={opt}
                    role="radio"
                    aria-checked={selected}
                    className={`quiz-option ${selected ? 'is-selected' : ''}`}
                    onClick={() => choose(i)}
                  >
                    {selected ? (
                      <Icon name="quizRadioSelected" size={20} />
                    ) : (
                      <span className="quiz-option__radio" aria-hidden />
                    )}
                    <span className="t-body c-primary">{opt}</span>
                  </button>
                );
              })}
            </div>
            <div className="question-card__footer">
              <button className="btn t-button" disabled={current === 0} onClick={() => go(current - 1)}>
                <Icon name="arrowLeftLine" />
                Previous
              </button>
              <button className={`quiz-flag-btn t-button ${isFlagged ? 'is-on' : ''}`} onClick={toggleFlag} aria-pressed={isFlagged}>
                <Icon name="flagLink" />
                {isFlagged ? 'Flagged for review' : 'Flag for review'}
              </button>
              <span className="question-card__spacer" />
              {isLast ? (
                <button className="btn btn--primary t-button" onClick={() => setConfirmOpen(true)}>
                  Review and submit
                  <Icon name="arrowRightWhite" />
                </button>
              ) : (
                <button className="btn btn--primary t-button" onClick={() => go(current + 1)}>
                  Next question
                  <Icon name="arrowRightWhite" />
                </button>
              )}
            </div>
          </section>

          <LayeredCard title="Your quiz" footer={<p className="t-body-sm c-secondary">Answers save as you go</p>}>
            <div className={`quiz-timer ${lowTime ? 'is-low' : ''}`} role="timer" aria-live={lowTime ? 'assertive' : 'off'}>
              <Icon name="timerYellow" size={20} />
              <div className="quiz-timer__text">
                <p className="t-label c-primary">{formatClock(remainingSec)} left</p>
                <p className="t-caption c-secondary">{quiz.limitSec / 60} min limit · auto-submits at 00:00</p>
              </div>
            </div>
            <div className="quiz-count">
              <p className="t-label c-primary">Questions</p>
              <p className="t-caption c-secondary">
                {answeredCount} of {total} answered
              </p>
            </div>
            <div className="quiz-grid">
              {quiz.questions.map((_, i) => {
                const state = i === current ? 'current' : answers[i] !== null ? 'answered' : 'unseen';
                return (
                  <button
                    key={i}
                    className={`quiz-grid__item quiz-grid__item--${state} t-label-sm`}
                    onClick={() => go(i)}
                    aria-current={i === current ? 'step' : undefined}
                    aria-label={`Question ${i + 1}${answers[i] !== null ? ', answered' : ''}${flagged.includes(i) ? ', flagged' : ''}`}
                  >
                    {i + 1}
                    {flagged.includes(i) && <Icon name="quizFlagDot" size={8} className="quiz-grid__flag" />}
                  </button>
                );
              })}
            </div>
            <div className="quiz-legend t-caption c-secondary">
              <span>
                <i className="quiz-legend__swatch quiz-legend__swatch--answered" />
                Answered
              </span>
              <span>
                <i className="quiz-legend__swatch quiz-legend__swatch--flagged" />
                Flagged
              </span>
              <span>
                <i className="quiz-legend__swatch quiz-legend__swatch--unseen" />
                Not seen
              </span>
            </div>
            <button className="btn t-button quiz-submit" onClick={() => setConfirmOpen(true)}>
              Submit quiz
            </button>
            <p className="t-caption c-tertiary">You can submit any time; unanswered questions count as wrong.</p>
          </LayeredCard>
        </div>
      </div>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Submit your quiz?" width={440}>
        <div className="quiz-confirm">
          <p className="t-body c-secondary">
            {unanswered > 0
              ? `${unanswered} of ${total} questions have no answer and will count as wrong.`
              : 'Every question has an answer.'}
            {flagged.length > 0 && ` You flagged ${flagged.length === 1 ? 'question' : 'questions'} ${flagged.map((f) => f + 1).join(', ')} for review.`}
          </p>
          <p className="t-body-sm c-tertiary">
            This uses attempt {results.length + 1} of {quiz.maxAttempts}. Your best score counts.
          </p>
          <div className="quiz-confirm__actions">
            {unanswered > 0 && (
              <button
                className="btn t-button"
                onClick={() => {
                  setConfirmOpen(false);
                  go(answers.findIndex((a) => a === null));
                }}
              >
                Go to first unanswered
              </button>
            )}
            <button className="btn btn--primary t-button" onClick={() => submit(attempt)}>
              Submit quiz
            </button>
          </div>
        </div>
      </Modal>
    </PageFrame>
  );
}
