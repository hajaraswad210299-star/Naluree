import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Icon, LayeredCard, Modal, useToast } from '../../components/ui';
import { catalogEnrollment, catalogUnits, categoryName, findCatalogCourse, formatCatalogDuration, type CatalogCourse } from '../../data/catalog';
import { money } from '../../data/catalogCheckout';
import { formatClock } from '../../data/courseDetail';
import type { IconName } from '../../lib/assets';
import { enrolledCoursesOf, progressActions, savedCoursesOf, settingsOf, useProgressState } from '../../lib/progressStore';
import { formatMonthDay } from '../../lib/format';
import { VideoPlayer } from '../lesson/VideoPlayer';
import { CatalogCover, CatalogMissing, CatalogPageFrame, catalogPath, checkoutPath, useFreeEnrollment } from './catalogUi';
import '../lesson/lesson.css';

const detailTabs = [['overview', 'Overview'], ['curriculum', 'Curriculum'], ['instructor', 'Instructor'], ['reviews', 'Reviews']] as const;
const noop = () => {};
const number = (n: number) => n.toLocaleString('en-US');
const initials = (name: string) => name.replace(/^Dr\.\s*/, '').split(/\s+/).slice(0, 2).map((word) => word[0]).join('');

function EnrollmentCard({ course, enrolled, preview, onEnroll }: { course: CatalogCourse; enrolled: boolean; preview: () => void; onEnroll: () => void }) {
  const state = useProgressState();
  const toast = useToast();
  const saved = savedCoursesOf(state).some(({ id }) => id === course.id);
  const lessons = catalogUnits(course).flatMap((unit) => unit.lessons);
  const quizzes = lessons.filter(({ type }) => type === 'quiz').length;
  const projects = lessons.filter(({ type }) => type === 'project').length;
  const includes: [IconName, string][] = [
    ['catalogIncludeVideo', `${course.lessonCount} lessons · ${formatCatalogDuration(course.minutes)} of video`],
    ['catalogIncludeQuiz', `${quizzes} ${quizzes === 1 ? 'quiz' : 'quizzes'} with instant feedback`],
    ['catalogIncludeProject', course.projectLabel ?? `${projects} hands-on ${projects === 1 ? 'project' : 'projects'}`],
    ['catalogIncludeCertificate', 'Certificate of completion'], ['catalogIncludePhone', 'Lifetime access on mobile and desktop'],
  ];
  return <LayeredCard className="catalog-layer catalog-enroll" radius="lg" footer={
    <p className="catalog-layer__footer t-label-sm c-secondary"><Icon name="catalogGuarantee" size={14} />
      {course.price ? '30-day money-back guarantee' : 'Free to keep · no card needed'}</p>}>
      <div className="catalog-enroll__media">
        <CatalogCover course={course} />
        <button type="button" onClick={preview} className="catalog-preview-pill t-label-sm"><Icon name="catalogPreview" size={14} />
          Preview this course · 2 free lessons</button>
      </div>
      <div className="catalog-enroll__body">
        <p className="catalog-enroll__price"><strong className="t-h3">{course.price ? money(course.price) : 'Free'}</strong>
          <span className="t-body-sm c-secondary">{course.price ? 'one-time payment' : 'no payment or card needed'}</span></p>
        {enrolled ? <Link className="btn btn--primary t-button" to={`/courses/${course.id}`}>Go to course</Link> :
          course.price ? <Link className="btn btn--primary t-button" to={checkoutPath(course.id)}>Enroll now</Link> :
            <button className="btn btn--primary t-button" type="button" onClick={onEnroll}>Enroll free</button>}
        <button className="btn t-button" type="button" aria-pressed={saved} onClick={() => {
          if (saved) progressActions.removeSavedCourse(course.id);
          else progressActions.saveCatalogCourse(course.id);
          toast(saved ? 'Removed from saved courses' : 'Saved for later');
        }}><Icon name={saved ? 'catalogEnrolled' : 'catalogBookmark'} />{saved ? 'Saved for later' : 'Save for later'}</button>
        <div className="catalog-enroll__includes">
          <h2 className="t-label">This course includes</h2>
          <ul>{includes.map(([icon, label]) => <li className="t-body-sm c-secondary" key={icon}><Icon name={icon} />{label}</li>)}</ul>
        </div>
      </div>
  </LayeredCard>;
}

function Curriculum({ course, enrolled, openPreview }: { course: CatalogCourse; enrolled: boolean; openPreview: (lesson: number) => void }) {
  const units = catalogUnits(course);
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));
  let lessonNumber = 0;
  return <section id="curriculum" className="catalog-detail-section">
    <header className="catalog-detail-section__heading">
      <h2 className="t-h4">Curriculum</h2>
      <p className="t-body-sm c-secondary">{units.length} sections · {course.lessonCount} lessons · {formatCatalogDuration(course.minutes)}</p>
    </header>
    <div className="catalog-units">
      {units.map((unit, index) => {
        const expanded = open.has(index);
        const rows = unit.lessons.map((lesson) => ({ ...lesson, number: ++lessonNumber }));
        return <section key={unit.title} className="catalog-unit">
          <button type="button" className="catalog-unit__heading" aria-expanded={expanded} aria-controls={`catalog-unit-${index}`}
            onClick={() => setOpen((current) => {
              const next = new Set(current);
              if (next.has(index)) next.delete(index); else next.add(index);
              return next;
            })}>
            <span><span className="t-label">Section {index + 1}: {unit.title}</span><span className="t-caption c-tertiary">{unit.lessons.length} lessons · {formatCatalogDuration(unit.minutes)}</span></span>
            <Icon name="catalogChevron" size={14} className={expanded ? 'catalog-rotate' : undefined} />
          </button>
          {expanded && <div id={`catalog-unit-${index}`} className="catalog-unit__lessons">
            {rows.map((lesson) => {
              const preview = lesson.number <= 2;
              const locked = !preview && !enrolled;
              const body = <>
                <Icon name={locked ? 'catalogLocked' : 'catalogPreviewStatus'} size={20} />
                <span className="catalog-unit__lesson-info"><span className="t-label">{lesson.title}</span>
                  <span className="t-caption c-tertiary"><Icon name="catalogTypeVideo" size={12} />
                    {lesson.type === 'quiz' ? `Quiz · ${lesson.questions} questions` : lesson.type === 'project' ? 'Project' : `Video${preview ? ' · Free preview' : ''}`}</span></span>
                <span className="t-label c-secondary">{formatClock(lesson.seconds)}</span>
              </>;
              return enrolled ? <Link key={lesson.number} to={`/courses/${course.id}/lessons/${lesson.number}`} className="catalog-unit__lesson">{body}</Link> :
                preview ? <button key={lesson.number} type="button" onClick={() => openPreview(lesson.number)} className="catalog-unit__lesson">{body}</button> :
                  <div key={lesson.number} className="catalog-unit__lesson is-locked" aria-label={`${lesson.title}, available after enrollment`}>{body}</div>;
            })}
          </div>}
        </section>;
      })}
    </div>
  </section>;
}

function PreviewDialog({ course, initialLesson, close }: { course: CatalogCourse; initialLesson: number; close: () => void }) {
  const [selection, select] = useState(initialLesson);
  useLayoutEffect(() => {
    const trigger = document.activeElement;
    return () => {
      if (trigger instanceof HTMLElement) requestAnimationFrame(() => {
        if (trigger.isConnected && !document.querySelector('.catalog-preview-modal')) trigger.focus({ preventScroll: true });
      });
    };
  }, []);
  const lessons = catalogUnits(course).flatMap(({ lessons }) => lessons).slice(0, 2);
  const lesson = lessons[selection - 1] ?? lessons[0];
  const transcript = [
    { at: 0, text: `Welcome to ${course.title}. This is a preview of ${lesson.title}.` },
    { at: Math.round(lesson.seconds / 3), text: course.outcomes[0] },
    { at: Math.round(lesson.seconds / 1.5), text: course.outcomes[1] },
  ];
  return <Modal open onClose={close} title="Preview this course" closeIcon="closeSecondary" className="catalog-preview-modal" width={700}>
    <div className="catalog-preview-dialog">
      <p className="t-body c-secondary">{course.title} · 2 free lessons · demo playback</p>
      <VideoPlayer key={selection} poster={catalogEnrollment(course, 0).cover} label={lesson.title} duration={lesson.seconds} initialTime={0}
        transcript={transcript} onProgress={noop} onEnded={noop} endSlot={<p className="t-h5">Preview complete</p>} />
      <div role="group" aria-label="Preview lessons" className="catalog-chips">
        {lessons.map((item, index) => <button type="button" key={item.title} className="chip-btn catalog-chip t-label"
          aria-pressed={index + 1 === selection} onClick={() => select(index + 1)}>{index + 1}. {item.title}</button>)}
      </div>
    </div>
  </Modal>;
}

function Instructor({ course }: { course: CatalogCourse }) {
  return <section id="instructor" className="catalog-detail-section">
    <h2 className="t-h4">Instructor</h2>
    <div className="catalog-panel catalog-instructor">
      <span className="catalog-initials t-h5">{initials(course.instructor)}</span>
      <div><p className="t-h5">{course.instructor}</p><p className="t-body-sm c-secondary">{course.instructorRole}</p></div>
      <div className="catalog-instructor__stats t-body-sm c-secondary"><span>{course.instructorCourses} courses</span><span>{number(course.learners)} learners</span><span>{course.rating.toFixed(1)} rating</span></div>
    </div>
  </section>;
}

function Reviews({ course }: { course: CatalogCourse }) {
  const state = useProgressState();
  const posted = state.courseReviews[course.id];
  const reviews = [
    ...(posted ? [{ name: settingsOf(state).profile.displayName, text: posted.text, rating: posted.rating, date: formatMonthDay(new Date(posted.postedAt)) }] : []),
    ...(course.reviews ?? []),
  ];
  const breakdown = [82, 14, 3, 1, 0];
  return <section id="reviews" className="catalog-detail-section">
    <h2 className="t-h4">Reviews</h2>
    <div className="catalog-panel catalog-reviews">
      <div className="catalog-rating-summary">
        <div><p className="t-h2">{course.rating.toFixed(1)}</p>
          <div className="catalog-chips" aria-hidden="true">{[1, 2, 3, 4, 5].map((star) => <Icon key={star} name="catalogMetaStar" size={14} />)}</div>
          <p className="t-body-sm c-secondary">{number(course.reviewCount)} reviews</p></div>
        <div className="catalog-rating-bars">{breakdown.map((value, index) => <div className="t-caption" key={index}>
          <span>{5 - index} stars</span><progress max={100} value={value} aria-label={`${5 - index} stars`} /><span>{value}%</span></div>)}</div>
      </div>
      {reviews.map((review, index) => <article className="catalog-review" key={`${review.name}/${index}`}>
        <span className="catalog-initials t-label-sm">{initials(review.name)}</span>
        <div><p className="t-label">{review.name}</p><p className="t-caption c-tertiary">{review.rating}/5 · {review.date}</p><p className="t-body-sm">{review.text}</p></div>
      </article>)}
    </div>
  </section>;
}

export function CatalogDetailPage() {
  const { courseId = '', stage } = useParams();
  const baseCourse = findCatalogCourse(courseId);
  const progress = useProgressState();
  const postedReview = progress.courseReviews[courseId];
  const course = baseCourse && postedReview ? { ...baseCourse,
    reviewCount: baseCourse.reviewCount + 1,
    rating: (baseCourse.rating * baseCourse.reviewCount + postedReview.rating) / (baseCourse.reviewCount + 1),
  } : baseCourse;
  const enrolled = enrolledCoursesOf(progress).some(({ id }) => id === courseId);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const enrollFree = useFreeEnrollment();
  const root = useRef<HTMLDivElement>(null);
  const active = detailTabs.find(([key]) => key === params.get('tab'))?.[0] ?? 'overview';
  const previewing = stage === 'preview';
  const previewNumber = params.get('lesson') === '2' ? 2 : 1;
  const openPreview = (lesson = 1) => {
    const next = new URLSearchParams(params);
    if (lesson > 1) next.set('lesson', String(lesson));
    navigate({ pathname: `${catalogPath(courseId)}/preview`, search: next.toString() });
  };
  const closePreview = useCallback(() => {
    const next = new URLSearchParams(params);
    next.delete('lesson');
    navigate({ pathname: catalogPath(courseId), search: next.toString() }, { replace: true });
  }, [navigate, params, courseId]);
  const scrollToTab = useCallback((tab: typeof active) => {
    const rootElement = root.current;
    if (!rootElement) return;
    if (tab === 'overview') rootElement.closest('.main-panel__scroll')?.scrollTo(0, 0);
    else document.getElementById(tab)?.scrollIntoView({ block: 'start' });
  }, []);
  useEffect(() => {
    if (!previewing) scrollToTab(active);
  }, [active, previewing, courseId, scrollToTab]);
  const openTab = (tab: typeof active) => {
    if (tab === active) scrollToTab(tab);
    else setParams(tab === 'overview' ? {} : { tab });
  };
  if (!course || stage && !previewing) return <CatalogMissing />;

  const meta: [IconName, string][] = [
    ['catalogMetaStar', `${course.rating.toFixed(1)} (${number(course.reviewCount)} reviews)`],
    ['catalogMetaPeople', `${number(course.learners)} learners`], ['catalogMetaClock', formatCatalogDuration(course.minutes)],
    ['catalogMetaPlay', `${course.lessonCount} lessons`], ['catalogMetaUpdated', `Updated ${course.updated}`],
  ];
  return <CatalogPageFrame course={course} resetKey={course.id}>
    <div ref={root} className="catalog-two-columns">
      <div className="catalog-detail-main">
        <header className="catalog-detail-header">
          <div className="catalog-chips"><span className="badge badge--info t-label-sm">{categoryName(course.category)}</span>
            <span className="badge t-label-sm">{course.level}</span>{course.badge && <span className="badge catalog-badge-warm t-label-sm">{course.badge}</span>}</div>
          <h1 className="t-h2">{course.title}</h1>
          <p className="catalog-detail-description c-secondary">{course.description}</p>
          <div className="catalog-detail-meta">{meta.map(([icon, text]) => <span className="t-body-sm c-secondary" key={icon}><Icon name={icon} size={14} />{text}</span>)}</div>
          <a href="#instructor" className="catalog-detail-instructor" onClick={(event) => { event.preventDefault(); openTab('instructor'); }}>
            <span className="catalog-initials t-label-sm">{initials(course.instructor)}</span>
            <span><span className="t-label">{course.instructor}</span><span className="t-caption c-tertiary">{course.instructorRole} · {course.instructorCourses} courses on Naluree</span></span>
          </a>
        </header>
        <nav className="tabs catalog-detail-tabs" aria-label="Course information">
          {detailTabs.map(([key, label]) => <button type="button" onClick={() => openTab(key)}
            key={key} className={`tab t-label${key === active ? ' is-active' : ''}`} aria-current={key === active ? 'location' : undefined}>{label}</button>)}
        </nav>
        <section className="catalog-panel catalog-outcomes" aria-labelledby="catalog-outcomes-title">
          <h2 id="catalog-outcomes-title" className="t-h5">What you will learn</h2>
          <ul>{course.outcomes.map((outcome) => <li key={outcome} className="t-body-sm"><Icon name="catalogCheckGreen" size={16} />{outcome}</li>)}</ul>
        </section>
        <Curriculum key={course.id} course={course} enrolled={enrolled} openPreview={openPreview} />
        <Instructor course={course} />
        <Reviews course={course} />
      </div>
      <EnrollmentCard course={course} enrolled={enrolled} preview={() => openPreview()} onEnroll={() => enrollFree(course)} />
    </div>
    {previewing && <PreviewDialog key={`${courseId}/${previewNumber}`} course={course} initialLesson={previewNumber} close={closePreview} />}
  </CatalogPageFrame>;
}
