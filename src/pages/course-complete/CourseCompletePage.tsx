import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon, useToast } from '../../components/ui';
import { assignments } from '../../data/assignments';
import { catalogCourses, findCatalogCourse, formatCatalogDuration } from '../../data/catalog';
import { certificateDate, certificateLinkedInUrl } from '../../data/certificates';
import { completedQuizSeed, completionRecommendations, completionReviewSeed } from '../../data/courseCompletion';
import { getCourseDetail } from '../../data/courseDetail';
import { progressQuizSeed } from '../../data/progress';
import { quizzes, seedResults } from '../../data/quizzes';
import type { IconName } from '../../lib/assets';
import { earnedCertificatesOf } from '../../lib/certificateRecords';
import { formatMonthDay } from '../../lib/format';
import { billingPurchasesOf, catalogOf, enrolledCoursesOf, lessonKey, progressActions, useProgressState, withProgress } from '../../lib/progressStore';
import { CatalogCard } from '../catalog/CatalogPage';
import { CatalogCover, useFreeEnrollment } from '../catalog/catalogUi';
import './course-complete.css';

const ratingLabels = ['Poor', 'Fair', 'Good', 'Great', 'Excellent'];

function Stat({ icon, tone, label, value, detail }: { icon: IconName; tone: string; label: string; value: string; detail: string }) {
  return <div className="completion-stat">
    <span className={`completion-stat__icon completion-stat__icon--${tone}`}><Icon name={icon} size={20} /></span>
    <span><span className="t-caption c-tertiary">{label}</span><strong className="t-h5">{value}</strong><span className="t-body-sm c-secondary">{detail}</span></span>
  </div>;
}

function Review({ id, instructor }: { id: string; instructor: string }) {
  const posted = useProgressState().courseReviews[id];
  const defaultReview = id === completionReviewSeed.courseId ? completionReviewSeed : undefined;
  const [rating, setRating] = useState(posted?.rating ?? defaultReview?.rating ?? 0);
  const [text, setText] = useState(posted?.text ?? defaultReview?.text ?? '');
  const [editing, setEditing] = useState(!posted);
  const inputId = useId();
  const toast = useToast();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!progressActions.saveCourseReview(id, rating, text)) return;
    setEditing(false);
    toast(posted ? 'Review updated' : 'Review posted');
  }

  return <form className="completion-review" onSubmit={submit}>
    <div className="completion-review__summary">
      <h2 className="t-h5">How was this course?</h2>
      <p className="t-body-sm c-secondary">Your rating helps other students choose. {instructor} sees your written review.</p>
      <fieldset className="completion-stars" aria-label="Course rating" disabled={!editing}>
        {ratingLabels.map((label, i) => (
          <label className="completion-stars__option" key={label}>
            <input type="radio" name="course-rating" value={i + 1} checked={rating === i + 1} onChange={() => setRating(i + 1)}
              aria-label={`${i + 1} of 5 · ${label}`} />
            <Icon name={i < rating ? 'completeStarFull' : 'completeStarEmpty'} size={28} />
          </label>
        ))}
      </fieldset>
      <p className="t-label-sm c-secondary" aria-live="polite">{rating ? `${rating} of 5 · ${ratingLabels[rating - 1]}` : 'Select a rating'}</p>
    </div>
    <div className="completion-review__writing">
      <label className="t-label" htmlFor={inputId}>{editing ? 'Write a review (optional)' : 'Your review'}</label>
      <textarea id={inputId} className="t-body" rows={3} maxLength={1000} readOnly={!editing} placeholder="What worked well for you?"
        value={text} onChange={(event) => setText(event.target.value)} />
      <div className="completion-review__actions">
        {editing ? <button className="btn btn--primary t-button" type="submit" disabled={!rating}>{posted ? 'Save review' : 'Post review'}</button>
          : <><p className="t-body-sm c-success" role="status">Review posted</p><button className="btn t-button" type="button" onClick={() => setEditing(true)}>Edit review</button></>}
      </div>
    </div>
  </form>;
}

export function CourseCompletePage() {
  const { courseId = '' } = useParams();
  const state = useProgressState();
  const enrollFree = useFreeEnrollment();
  const page = useRef<HTMLDivElement>(null);
  const enrolled = enrolledCoursesOf(state);
  const base = getCourseDetail(courseId, enrolled);
  const detail = base && withProgress(base, state);
  const earned = detail?.course.progress === 100 ? earnedCertificatesOf(state) : [];
  const certificate = earned.find(({ course }) => course.id === courseId);
  const coursePath = `/courses/${courseId}`;
  useEffect(() => {
    page.current?.closest('.main-panel__scroll')?.scrollTo({ top: 0 });
  }, [courseId]);

  if (!detail || !certificate) return <PageFrame topBar={<TopBar crumbs={[{ label: 'Courses', to: '/courses' }, { label: 'Course completion' }]} />}>
    <div className="course-home">
      <div className="panel-empty panel-empty--page">
        <h1 className="t-h5">{detail ? 'Your course is still in progress' : 'Course unavailable'}</h1>
        <p className="t-body-sm c-secondary">{detail ? 'Finish the remaining lessons to unlock your certificate.' : 'Open My Courses to see the courses you can access.'}</p>
        <Link className="btn t-button" to={detail ? coursePath : '/courses'}>{detail ? 'Back to the course' : 'Back to my courses'}</Link>
      </div>
    </div>
  </PageFrame>;

  const { course } = detail;
  const catalog = findCatalogCourse(course.id);
  const enrolledIds = new Set(enrolled.map(({ id }) => id));
  const count = earned.filter(({ course }) => enrolledIds.has(course.id)).length;
  const uxQuizzes = completedQuizSeed[course.id] ?? [];
  const results = [
    ...uxQuizzes.map((score) => ({ score, passed: true })),
    ...progressQuizSeed.filter(({ key }) => key.split('/')[0] === course.id).map(({ score }) => ({ score, passed: true })),
    ...quizzes.filter((quiz) => quiz.courseId === course.id).flatMap((quiz) => {
      const key = lessonKey(course.id, quiz.lesson);
      const attempts = state.quizResults[key] ?? (seedResults[key] ? [seedResults[key]] : []);
      const best = attempts.length ? Math.max(...attempts.map(({ score }) => score)) : undefined;
      return best === undefined ? [] : [{ score: best, passed: best >= quiz.passMark }];
    }),
  ];
  const quizAverage = results.length ? Math.round(results.reduce((sum, result) => sum + result.score, 0) / results.length) : undefined;
  const project = assignments.find((item) => item.courseId === course.id && item.lesson === course.lessons);
  const submission = project ? state.assignments[project.id] ?? project.seed : undefined;
  const projectScore = submission?.grade?.scores.reduce((sum, score) => sum + score, 0);
  const purchase = billingPurchasesOf(state).find((item) => item.courseId === course.id && item.date <= certificate.issued)?.date;
  const enrollment = catalogOf(state).orders.find((item) => item.courseId === course.id && (item.status === 'free' || item.status === 'paid'));
  const began = purchase ?? (enrollment ? new Date(enrollment.confirmedAt ?? enrollment.placedAt) : undefined);
  const days = began ? Math.max(0, Math.round((certificate.issued.getTime() - began.getTime()) / 86_400_000)) : undefined;
  const time = days === undefined ? '—' : days === 0 ? 'Same day' : days < 7 ? `${days} ${days === 1 ? 'day' : 'days'}` : `${Math.round(days / 7)} ${days < 11 ? 'week' : 'weeks'}`;
  const date = certificateDate(certificate.issued);
  const certificatePath = '/certificates/' + encodeURIComponent(certificate.id);
  const publicUrl = state.publicCertificates[certificate.id] === false ? undefined : new URL('/c/' + encodeURIComponent(certificate.id), location.origin).href;
  const recommended = course.id === completionReviewSeed.courseId
    ? completionRecommendations.flatMap((id) => { const item = findCatalogCourse(id); return item ? [item] : []; })
    : catalogCourses.filter((item) => item.category === course.category && !enrolledIds.has(item.id)).slice(0, 3);
  const included = [`All ${course.lessons} lessons`, ...(results.length ? [`${results.length} ${results.length === 1 ? 'quiz' : 'quizzes'}`] : []), ...(projectScore !== undefined ? ['the final project'] : [])];
  const summary = new Intl.ListFormat('en-US').format(included).replace(/, and /, ' and ');

  return <PageFrame topBar={<TopBar crumbs={[{ label: 'Courses', to: '/courses' }, { label: course.title, to: coursePath }, { label: 'Completed' }]} />}>
    <div className="catalog-page course-complete" ref={page}>
      <section className="catalog-success-hero" aria-labelledby="completion-title">
        <div className="catalog-success-hero__card">
          <div className="catalog-success-hero__main">
            <p className="catalog-success-status t-caption"><Icon name="statusDot" size={8} />Course completed · {date}</p>
            <div><h1 id="completion-title" className="t-h3">You finished {course.title}</h1>
              <p className="catalog-success-message t-body-sm">{summary} are done. Your certificate is ready to view and share.</p></div>
            <div className="catalog-success-actions">
              <Link className="btn t-label" to={certificatePath}><Icon name="completeAward" />View certificate</Link>
              <a className="btn t-label" href={certificateLinkedInUrl(certificate, publicUrl)} target="_blank" rel="noreferrer"><Icon name="completeLinkedin" size={14} />Share on LinkedIn</a>
            </div>
          </div>
          <Link className="catalog-success-hero__media" to={certificatePath} aria-label="Open earned certificate">
            {catalog ? <CatalogCover course={catalog} /> : <img className="completion-course-cover" src={course.cover} alt="" />}
            <span className="t-label-sm catalog-success-preview"><Icon name="resultPillPlay" size={14} />Certificate earned</span>
          </Link>
        </div>
        <p className="catalog-success-hero__footer t-label-sm"><Icon name="flashLimeText" size={14} />Added to Certificates · {count} of your {enrolled.length} courses completed</p>
      </section>
      <div className="completion-stats">
        <Stat icon="completeLessons" tone="blue" label="Lessons" value={`${detail.completedLessons} of ${course.lessons}`} detail={`${catalog ? formatCatalogDuration(catalog.minutes) : detail.duration} of video`} />
        <Stat icon="completeQuiz" tone="lime" label="Quiz average" value={quizAverage === undefined ? '—' : `${quizAverage}%`}
          detail={results.length ? `${results.filter(({ passed }) => passed).length} of ${results.length} passed` : 'No graded quizzes recorded'} />
        <Stat icon="completeProject" tone="violet" label="Final project" value={projectScore === undefined ? submission?.status === 'submitted' ? 'Submitted' : '—' : `${projectScore} / ${project?.points}`}
          detail={projectScore === undefined ? project ? 'No grade recorded' : 'No graded final project' : `graded by ${project?.grader.name}`} />
        <Stat icon="completeTime" tone="yellow" label="Finished in" value={time} detail={began ? `${formatMonthDay(began)} – ${formatMonthDay(certificate.issued)}` : `Completed ${formatMonthDay(certificate.issued)}`} />
      </div>
      <Review key={course.id} id={course.id} instructor={course.instructor} />
      <section className="completion-recommendations">
        <header><h2 className="t-h4">Keep going</h2><p className="t-body-sm c-secondary">{course.id === completionReviewSeed.courseId ? 'Students who finished UX Research often take these next' : 'Explore more courses in this category'}</p></header>
        {recommended.length ? <div className="catalog-grid">{recommended.map((item) => <CatalogCard key={item.id} course={item}
          enrolled={enrolledIds.has(item.id)} ratingIcon="completeRating" free={() => enrollFree(item)} />)}</div> : <Link className="btn t-button" to="/catalog">Browse catalog</Link>}
      </section>
    </div>
  </PageFrame>;
}
