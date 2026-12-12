import { icons } from '../../lib/assets';
import { useNavigate } from 'react-router-dom';
import { Dropdown, Icon, useToast } from '../../components/ui';
import { demoNow } from '../../data/dashboard';
import type { EnrolledCourse, SavedCourse } from '../../data/courses';
import { formatDayTime, formatMonthDay, formatRelativeDay } from '../../lib/format';

const nextLessonUrl = (c: EnrolledCourse) =>
  `/courses/${c.id}/lessons/${Math.min(Math.floor((c.progress / 100) * c.lessons) + 1, c.lessons)}`;

function CourseMenu({ course, onLeave }: { course: EnrolledCourse; onLeave: (c: EnrolledCourse) => void }) {
  const navigate = useNavigate();
  const toast = useToast();
  const done = course.progress >= 100;
  return (
    <Dropdown
      align="right"
      label={`${course.title} options`}
      renderTrigger={(p) => (
        <button
          {...p}
          className="glass-icon-btn"
          aria-label={`Options for ${course.title}`}
          onClick={(e) => {
            e.stopPropagation();
            p.onClick();
          }}
        >
          <Icon name="moreVertical" />
        </button>
      )}
      items={[
        { label: 'Open course', onSelect: () => navigate(`/courses/${course.id}`) },
        done
          ? { label: 'View certificate', onSelect: () => navigate(`/certificates/${course.id}`) }
          : { label: 'Course outline', onSelect: () => navigate(`/courses/${course.id}/outline`) },
        {
          label: 'Copy link',
          onSelect: () => {
            void navigator.clipboard?.writeText(`${location.origin}/courses/${course.id}`);
            toast('Course link copied');
          },
        },
        { label: 'Leave course', danger: true, onSelect: () => onLeave(course) },
      ]}
    />
  );
}

/** Course Card / Progress — enrolled course still in progress. */
export function CourseCard({ course, onLeave }: { course: EnrolledCourse; onLeave: (c: EnrolledCourse) => void }) {
  const navigate = useNavigate();
  if (course.progress >= 100) return <CompletedCourseCard course={course} onLeave={onLeave} />;

  return (
    <article className="course-card" onClick={() => navigate(`/courses/${course.id}`)}>
      <div className="course-card__image">
        <img src={course.cover} alt="" />
        <span className="glass-chip t-caption">
          <Icon name="history" size={14} />
          Last opened · {formatRelativeDay(course.lastOpened, demoNow)}
        </span>
        <div className="course-card__menu">
          <CourseMenu course={course} onLeave={onLeave} />
        </div>
      </div>
      <div className="course-card__footer">
        <div className="course-card__title-row">
          <div className="course-card__stack">
            <h3 className="t-label c-primary truncate">{course.title}</h3>
            <span className="t-caption c-tertiary truncate">
              {course.instructor} · {course.lessons} lessons
            </span>
          </div>
          <button
            className="pill-btn pill-btn--md"
            onClick={(e) => {
              e.stopPropagation();
              navigate(nextLessonUrl(course));
            }}
          >
            <Icon name="playSm" size={12} />
            <span className="t-label">Continue</span>
          </button>
        </div>
        <div className="course-card__progress">
          <div
            className="course-card__bar"
            role="progressbar"
            aria-valuenow={course.progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${course.title} progress`}
          >
            <span style={{ width: `${course.progress}%` }} />
          </div>
          <span className="t-caption c-secondary">{course.progress}%</span>
        </div>
      </div>
    </article>
  );
}

/** Course Card / Photo — completed course with the certificate action. */
function CompletedCourseCard({ course, onLeave }: { course: EnrolledCourse; onLeave: (c: EnrolledCourse) => void }) {
  const navigate = useNavigate();
  return (
    <article className="course-card course-card--photo" onClick={() => navigate(`/courses/${course.id}`)}>
      <div className="course-card__image course-card__image--tall">
        <img src={course.cover} alt="" />
        <div className="course-card__scrim" />
        <span className="glass-chip t-caption">
          <Icon name="checkboxCircleFill" size={14} />
          Completed
        </span>
        <div className="course-card__menu">
          <CourseMenu course={course} onLeave={onLeave} />
        </div>
        <div className="course-card__bottom">
          <div className="course-card__stack">
            <h3 className="t-h5 course-card__photo-title truncate">{course.title}</h3>
            <span className="t-caption course-card__photo-meta truncate">
              Completed {course.completedOn ? formatMonthDay(course.completedOn) : ''} · {course.instructor}
            </span>
          </div>
          <button
            className="glass-dark-btn"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/certificates/${course.id}`);
            }}
          >
            <Icon name="awardOnDark" size={14} />
            <span className="t-label">Certificate</span>
          </button>
        </div>
      </div>
    </article>
  );
}

/** List view row for an enrolled course. */
export function CourseRow({ course, onLeave }: { course: EnrolledCourse; onLeave: (c: EnrolledCourse) => void }) {
  const navigate = useNavigate();
  const done = course.progress >= 100;
  return (
    <article className="course-row" onClick={() => navigate(`/courses/${course.id}`)}>
      <img className="course-row__thumb" src={course.cover} alt="" />
      <div className="course-row__stack">
        <h3 className="t-label c-primary truncate">{course.title}</h3>
        <span className="t-caption c-tertiary truncate">
          {course.instructor} · {course.lessons} lessons · {course.category}
        </span>
      </div>
      <span className="t-caption c-tertiary course-row__opened">
        {done ? `Completed ${formatMonthDay(course.completedOn ?? course.lastOpened)}` : `Last opened · ${formatRelativeDay(course.lastOpened, demoNow)}`}
      </span>
      <div className="course-card__progress course-row__progress">
        <div className="course-card__bar">
          <span style={{ width: `${course.progress}%` }} />
        </div>
        <span className="t-caption c-secondary">{course.progress}%</span>
      </div>
      {done ? (
        <button
          className="btn btn--sm"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/certificates/${course.id}`);
          }}
        >
          <Icon name="award" size={14} />
          <span className="t-label">Certificate</span>
        </button>
      ) : (
        <button
          className="pill-btn pill-btn--md"
          onClick={(e) => {
            e.stopPropagation();
            navigate(nextLessonUrl(course));
          }}
        >
          <Icon name="playSm" size={12} />
          <span className="t-label">Continue</span>
        </button>
      )}
      <div onClick={(e) => e.stopPropagation()}>
        <CourseMenu course={course} onLeave={onLeave} />
      </div>
    </article>
  );
}

function SavedPlaceholder() {
  return (
    <div className="saved-pattern" aria-hidden>
      <img className="saved-pattern__dots" src={icons.patternDots} alt="" />
      <img className="saved-pattern__center" src={icons.patternRing76} width={152} height={152} alt="" />
      <img className="saved-pattern__center" src={icons.patternRing58} width={116} height={116} alt="" />
      <img className="saved-pattern__center" src={icons.patternRing42} width={84} height={84} alt="" />
      <img className="saved-pattern__orbit" src={icons.patternOrbitDot} width={5} height={5} alt="" style={{ marginLeft: 44.69, marginTop: -37.36 }} />
      <img className="saved-pattern__orbit" src={icons.patternOrbitDot} width={5} height={5} alt="" style={{ marginLeft: -60.55, marginTop: 45.48 }} />
      <img className="saved-pattern__orbit" src={icons.patternOrbitDot} width={5} height={5} alt="" style={{ marginLeft: 15.55, marginTop: 39.15 }} />
      <img className="saved-pattern__chip" src={icons.patternIconChip} width={70} height={70} alt="" />
      <img className="saved-pattern__center" src={icons.micPlaceholder} width={40} height={40} alt="" />
    </div>
  );
}

/** Course Card / Saved — bookmarked catalog course with quick actions. */
export function SavedCard({
  course,
  onEnroll,
  onRemove,
}: {
  course: SavedCourse;
  onEnroll: (c: SavedCourse) => void;
  onRemove: (c: SavedCourse) => void;
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const actions = [
    { label: 'Enroll', icon: 'addCircle' as const, run: () => onEnroll(course) },
    { label: 'Preview', icon: 'playCircleLine' as const, run: () => navigate(`/catalog/${course.id}/preview`) },
    {
      label: 'Share',
      icon: 'shareForward' as const,
      run: () => {
        void navigator.clipboard?.writeText(`${location.origin}/catalog/${course.id}`);
        toast('Link copied to clipboard');
      },
    },
    { label: 'Remove', icon: 'deleteBin' as const, run: () => onRemove(course) },
  ];

  return (
    <article className="saved-card">
      <div className={`saved-card__image ${course.cover ? '' : 'saved-card__image--placeholder'}`}>
        {course.cover ? <img className="saved-card__photo" src={course.cover} alt="" /> : <SavedPlaceholder />}
        <div className="saved-card__overlay">
          <button className="saved-card__bookmark" onClick={() => onRemove(course)} aria-label={`Remove ${course.title} from saved`} title="Remove from saved">
            <Icon name="bookmarkFill" />
          </button>
          <div className="saved-card__stack">
            <h3 className="t-label c-primary nowrap">{course.title}</h3>
            <span className="t-caption c-secondary nowrap">Saved {formatDayTime(course.savedAt)}</span>
          </div>
        </div>
      </div>
      <div className="saved-card__actions">
        {actions.map((a) => (
          <button key={a.label} className="saved-action" onClick={a.run}>
            <Icon name={a.icon} size={18} />
            <span className="t-caption">{a.label}</span>
          </button>
        ))}
        <Dropdown
          align="right"
          label={`More for ${course.title}`}
          renderTrigger={(p) => (
            <button {...p} className="saved-action">
              <Icon name="more2Fill" size={18} />
              <span className="t-caption">More</span>
            </button>
          )}
          items={[
            { label: 'View in catalog', onSelect: () => navigate(`/catalog/${course.id}`) },
            { label: 'Ask AI about this course', onSelect: () => navigate(`/ask-ai?course=${course.id}`) },
          ]}
        />
      </div>
    </article>
  );
}
