import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { Divider, Icon, LayeredCard, useToast } from '../../components/ui';
import type { CourseDetail, Resource } from '../../data/courseDetail';
import type { IconName } from '../../lib/assets';

/** Progress / Circular — the track comes from the kit, the arc is drawn from the value. */
export function ProgressRing({ value, size = 72 }: { value: number; size?: number }) {
  const stroke = size * 0.09;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={`${value}% complete`}>
      <Icon name="ringTrack" size={size} className="ring__track" />
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="ring__arc" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-action-primary)"
          strokeWidth={stroke}
          strokeDasharray={`${(c * Math.min(value, 100)) / 100} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ring__value t-label c-primary">{value}%</span>
    </div>
  );
}

export function ProgressCard({ detail }: { detail: CourseDetail }) {
  const { course, sections, completedLessons } = detail;
  const lessons = sections.flatMap((s) => s.lessons);
  const quizzes = lessons.filter((l) => l.type === 'quiz');
  const passed = quizzes.filter((l) => l.number <= completedLessons).length;
  const finished = course.progress >= 100;
  return (
    <LayeredCard
      title="Your progress"
      footer={
        finished ? (
          <Link to={`/certificates/${course.id}`} className="t-body-sm link-sm">
            View your certificate
          </Link>
        ) : (
          <p className="t-body-sm c-secondary">Certificate unlocks at 100%</p>
        )
      }
    >
      <div className="progress-top">
        <ProgressRing value={course.progress} />
        <div className="progress-top__text">
          <p className="t-h5 c-primary">{finished ? 'Course complete' : `${course.progress}% complete`}</p>
          <p className="t-caption c-tertiary">
            {detail.timeLeft} · {detail.pace}
          </p>
        </div>
      </div>
      <dl className="progress-stats">
        <div>
          <dt className="t-caption c-tertiary">Lessons</dt>
          <dd className="t-label c-primary">
            {Math.min(completedLessons, lessons.length)} of {lessons.length}
          </dd>
        </div>
        <div>
          <dt className="t-caption c-tertiary">Quizzes</dt>
          <dd className="t-label c-primary">{quizzes.length ? `${passed} of ${quizzes.length} passed` : 'None'}</dd>
        </div>
        <div>
          <dt className="t-caption c-tertiary">Time spent</dt>
          <dd className="t-label c-primary">{detail.timeSpent}</dd>
        </div>
      </dl>
    </LayeredCard>
  );
}

export function ComingUpCard({ detail }: { detail: CourseDetail }) {
  return (
    <LayeredCard title="Coming up">
      {detail.comingUp.length === 0 ? (
        <p className="t-body-sm c-tertiary">Nothing scheduled for this course.</p>
      ) : (
        <ul className="coming-up">
          {detail.comingUp.map((item, i) => (
            <Fragment key={item.id}>
              {i > 0 && <Divider />}
              <li>
                <Link to={item.href} className={`coming-up__item coming-up__item--${item.kind}`}>
                  <span className="coming-up__type" aria-hidden />
                  <span className="coming-up__text">
                    <span className="t-label c-primary truncate">{item.title}</span>
                    <span className="t-caption c-tertiary truncate">{item.meta}</span>
                  </span>
                  <span className="coming-up__timing t-caption">{item.timing}</span>
                </Link>
              </li>
            </Fragment>
          ))}
        </ul>
      )}
    </LayeredCard>
  );
}

const resourceIcon: Record<Resource['type'], IconName> = { pdf: 'resPdf', slides: 'resSlides', link: 'resLink' };

/** Resource Card — files download, links open in a new tab. */
export function ResourceItem({ resource }: { resource: Resource }) {
  const toast = useToast();
  const isLink = resource.type === 'link';
  return (
    <div className="resource">
      <span className={`resource__icon resource__icon--${resource.type}`}>
        <Icon name={resourceIcon[resource.type]} size={20} />
      </span>
      <span className="resource__info">
        <span className="t-label c-primary truncate">{resource.title}</span>
        <span className="t-caption c-tertiary truncate">{resource.meta}</span>
      </span>
      {isLink ? (
        <a
          className="icon-btn"
          href={resource.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open ${resource.title}`}
          title="Open link"
        >
          <Icon name="resExternal" />
        </a>
      ) : (
        <button
          className="icon-btn"
          aria-label={`Download ${resource.title}`}
          title="Download"
          onClick={() => toast(`Downloading ${resource.title}`)}
        >
          <Icon name="resDownload" />
        </button>
      )}
    </div>
  );
}

export function ResourcesCard({ detail }: { detail: CourseDetail }) {
  if (detail.resources.length === 0) return null;
  return (
    <LayeredCard title="Resources">
      <div className="resource-list">
        {detail.resources.map((r) => (
          <ResourceItem key={r.id} resource={r} />
        ))}
      </div>
    </LayeredCard>
  );
}
