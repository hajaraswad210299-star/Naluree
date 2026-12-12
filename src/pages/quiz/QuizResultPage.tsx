import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon } from '../../components/ui';
import { formatClock, getCourseDetail } from '../../data/courseDetail';
import { getQuiz, type QuizDef, type QuizQuestion } from '../../data/quizzes';
import type { IconName } from '../../lib/assets';
import { progressActions, useCourseProgress } from '../../lib/progressStore';
import { QuizNotFound, quizKey, useQuizResults } from './QuizPage';
import './quiz.css';

export function QuizResultPage() {
  const { courseId = '', lessonNumber = '' } = useParams();
  const navigate = useNavigate();
  const n = Number(lessonNumber);
  const detail = useCourseProgress(getCourseDetail(courseId));
  const quiz = getQuiz(courseId, n);
  const key = quizKey(courseId, n);
  const results = useQuizResults(key);
  const [showAll, setShowAll] = useState(false);
  if (!detail || !quiz) return <QuizNotFound courseId={courseId} lesson={n} />;

  const crumbs = [
    { label: 'Courses', to: '/courses' },
    { label: detail.course.title, to: `/courses/${courseId}` },
    { label: 'Quiz result' },
  ];
  const result = results[results.length - 1];
  if (!result) {
    return (
      <PageFrame topBar={<TopBar crumbs={crumbs} />}>
        <div className="quiz-page">
          <div className="panel-empty panel-empty--page">
            <p className="t-h5 c-primary">No attempts yet</p>
            <p className="t-body-sm c-tertiary">Take the quiz to see your score and a review of every answer.</p>
            <Link to={`/courses/${courseId}/lessons/${n}/quiz`} className="btn btn--primary t-button">
              Start quiz
            </Link>
          </div>
        </div>
      </PageFrame>
    );
  }

  const best = Math.max(...results.map((r) => r.score));
  const passed = best >= quiz.passMark;
  const retakesLeft = Math.max(0, quiz.maxAttempts - results.length);
  const nextLesson = n + 1;
  const totalLessons = detail.sections.reduce((c, s) => c + s.lessons.length, 0);
  const finished = passed && n === totalLessons && detail.completedLessons === totalLessons;
  const completePath = `/courses/${courseId}/complete`;
  const quizLessons = detail.sections.flatMap((s) => s.lessons).filter((l) => l.type === 'quiz');
  const quizzesPassed = quizLessons.filter((l) => l.number <= detail.completedLessons).length;
  const missed = quiz.questions.map((q, i) => ({ q, i, answer: result.answers[i] })).filter((x) => x.answer !== x.q.correct);
  const diff = result.score - quiz.classAverage;
  const mins = Math.floor(result.timeSec / 60);
  const secs = result.timeSec % 60;

  const retake = () => {
    progressActions.saveAttempt(key, null);
    navigate(`/courses/${courseId}/lessons/${n}/quiz`);
  };

  return (
    <PageFrame topBar={<TopBar crumbs={crumbs} />}>
      <div className="quiz-page">
        <section className="result-hero" aria-labelledby="result-title">
          <div className="result-hero__card">
            <div className="result-hero__left">
              <p className="result-hero__status t-body-sm">
                {passed ? <Icon name="resultDot" size={8} /> : <span className="result-hero__dot--fail" aria-hidden />}
                {passed ? 'Passed' : 'Not passed'} · {new Date(result.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
              <div className="result-hero__stack">
                <h1 id="result-title" className="t-h3">
                  You scored {result.score}% on {quiz.title}
                </h1>
                <p className="t-body-sm result-hero__muted">
                  {result.correct} of {result.total} correct in {mins} min {secs} s.{' '}
                  {best > result.score && `Your best score of ${best}% counts. `}
                  {passed
                    ? nextLesson <= totalLessons
                      ? `Pass mark is ${quiz.passMark}%, so lesson ${nextLesson} is now open.`
                      : finished ? `Pass mark is ${quiz.passMark}%, so the course is complete.` : 'Finish the remaining lessons to unlock your certificate.'
                    : `Pass mark is ${quiz.passMark}%. Review the missed questions${retakesLeft ? ' and retake when you are ready.' : '.'}`}
                </p>
              </div>
              <div className="result-hero__actions">
                {passed && nextLesson <= totalLessons ? (
                  <button className="result-btn result-btn--strong t-label" onClick={() => navigate(`/courses/${courseId}/lessons/${nextLesson}`)}>
                    <Icon name="arrowRightOnDark" />
                    Continue to lesson {nextLesson}
                  </button>
                ) : (
                  <button className="result-btn result-btn--strong t-label" onClick={() => navigate(finished ? completePath : `/courses/${courseId}`)}>
                    <Icon name="arrowRightOnDark" />
                    {finished ? 'Finish course' : 'Back to the course'}
                  </button>
                )}
                <button className="result-btn t-label" onClick={retake} disabled={retakesLeft === 0}>
                  <Icon name="refreshOnDark" />
                  {retakesLeft === 0 ? 'No retakes left' : 'Retake quiz'}
                </button>
              </div>
            </div>
            <button
              className="result-hero__media"
              onClick={() => navigate(finished ? completePath : `/courses/${courseId}/lessons/${passed && nextLesson <= totalLessons ? nextLesson : n}`)}
              aria-label={finished ? 'Open course completion' : passed && nextLesson <= totalLessons ? `Open lesson ${nextLesson}` : `Back to lesson ${n}`}
            >
              <img src={detail.course.cover} alt="" />
              <span className="result-hero__pill t-label-sm">
                <Icon name="resultPillPlay" size={14} />
                {finished ? 'Course complete' : passed && nextLesson <= totalLessons ? `Next: lesson ${nextLesson}` : `Review lesson ${n}`}
              </span>
            </button>
          </div>
          <p className="result-hero__footer t-label-sm">
            <Icon name="flashLimeText" size={14} />
            Best score counts · {retakesLeft === 1 ? '1 retake left' : `${retakesLeft} retakes left`} · quiz {quizzesPassed} of{' '}
            {quizLessons.length} passed in this course
          </p>
        </section>

        <div className="result-stats">
          <Stat icon="statCorrect" tone="success" label="Correct" value={String(result.correct)} sub={`of ${result.total} questions`} />
          <Stat
            icon="statIncorrect"
            tone="error"
            label="Incorrect"
            value={String(result.total - result.correct)}
            sub={missed.length ? 'review them below' : 'nothing to review'}
          />
          <Stat icon="statTime" tone="blue" label="Time" value={formatClock(result.timeSec)} sub={`of ${formatClock(quiz.limitSec)} allowed`} />
          <Stat
            icon="statClass"
            tone="lilac"
            label="Class average"
            value={`${quiz.classAverage}%`}
            sub={diff === 0 ? 'same as your score' : `you scored ${Math.abs(diff)} pts ${diff > 0 ? 'higher' : 'lower'}`}
          />
        </div>

        <section className="result-review" aria-labelledby="review-title">
          <header className="result-review__head">
            <h2 id="review-title" className="t-h4 c-primary">
              {showAll
                ? `All ${quiz.questions.length} questions`
                : missed.length
                  ? `Review your ${missed.length} missed ${missed.length === 1 ? 'question' : 'questions'}`
                  : 'Perfect score, nothing to review'}
            </h2>
            <p className="t-body-sm c-secondary">Explanations written by {quiz.author}</p>
          </header>
          {(showAll ? quiz.questions.map((q, i) => ({ q, i, answer: result.answers[i] })) : missed).map(({ q, i, answer }) => (
            <ReviewCard key={i} quiz={quiz} q={q} index={i} answer={answer} />
          ))}
          <button className="link-btn t-body-sm result-review__more" onClick={() => setShowAll((s) => !s)}>
            {showAll ? 'Show only missed questions' : `Show all ${quiz.questions.length} questions with answers`}
          </button>
        </section>
      </div>
    </PageFrame>
  );
}

function Stat({
  icon,
  tone,
  label,
  value,
  sub,
}: {
  icon: IconName;
  tone: 'success' | 'error' | 'blue' | 'lilac';
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="result-stat">
      <span className={`result-stat__chip result-stat__chip--${tone}`}>
        <Icon name={icon} size={20} />
      </span>
      <div className="result-stat__stack">
        <p className="t-caption c-tertiary">{label}</p>
        <p className="t-h4 c-primary">{value}</p>
        <p className="t-caption c-secondary">{sub}</p>
      </div>
    </div>
  );
}

function ReviewCard({ q, index, answer }: { quiz: QuizDef; q: QuizQuestion; index: number; answer: number | null }) {
  const right = answer === q.correct;
  return (
    <article className="review-card">
      <p className="t-label-sm c-tertiary">Question {index + 1}</p>
      <p className="t-label c-primary">{q.prompt}</p>
      {answer === null ? (
        <div className="review-option review-option--empty">
          <span className="review-option__indicator" />
          <span className="t-body c-secondary">No answer</span>
          <span className="review-option__fb t-label-sm c-tertiary">Unanswered</span>
        </div>
      ) : (
        !right && (
          <div className="review-option review-option--incorrect">
            <span className="review-option__indicator">
              <Icon name="optCloseWhite" size={14} />
            </span>
            <span className="t-body c-primary">{q.options[answer]}</span>
            <span className="review-option__fb t-label-sm">
              <Icon name="optIncorrectFb" size={14} />
              Incorrect
            </span>
          </div>
        )
      )}
      <div className="review-option review-option--correct">
        <span className="review-option__indicator">
          <Icon name="optCheckWhite" size={14} />
        </span>
        <span className="t-body c-primary">{q.options[q.correct]}</span>
        <span className="review-option__fb t-label-sm">
          <Icon name="optCorrectFb" size={14} />
          {right ? 'Your answer' : 'Correct'}
        </span>
      </div>
      <div className="review-explain">
        <Icon name="lightbulbInfo" />
        <p className="t-body-sm c-primary">{q.explanation}</p>
      </div>
    </article>
  );
}
