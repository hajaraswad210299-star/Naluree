import { useNavigate } from 'react-router-dom';
import { Icon, useToast } from '../../components/ui';
import { recommended, type RecommendedCourse } from '../../data/dashboard';
import { formatRupiahShort } from '../../lib/format';
import { enrolledCoursesOf, progressActions, settingsOf, useProgressState } from '../../lib/progressStore';

export function RecommendedCard({
  course,
  enrolled,
  onEnroll,
}: {
  course: RecommendedCourse;
  enrolled: boolean;
  onEnroll: () => void;
}) {
  const navigate = useNavigate();
  const detailUrl = `/catalog/${course.id}`;
  const isFree = course.price === null;

  return (
    <article
      className="rec-card"
      role="link"
      tabIndex={0}
      onClick={() => navigate(detailUrl)}
      onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && navigate(detailUrl)}
    >
      <div className="rec-card__cover">
        <img src={course.cover} alt="" />
        <span className="rec-chip rec-chip--left t-caption">{course.category}</span>
        <span className="rec-chip rec-chip--right t-caption">
          <Icon name="starFill" size={12} />
          {course.rating.toFixed(1)}
        </span>
      </div>
      <div className="rec-card__footer">
        <div className="rec-card__stack">
          <h3 className="t-label c-primary truncate">{course.title}</h3>
          <span className="t-caption c-tertiary truncate">{course.reason}</span>
        </div>
        {isFree || enrolled ? (
          <button
            className={`pill-btn ${enrolled ? 'pill-btn--done' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              if (!enrolled) onEnroll();
              else navigate(`/courses/${course.id}`);
            }}
          >
            {enrolled ? (
              <span className="t-label-sm">Start course</span>
            ) : (
              <>
                <Icon name="add" size={14} />
                <span className="t-label-sm">Enroll free</span>
              </>
            )}
          </button>
        ) : (
          <button
            className="pill-btn"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/catalog/${course.id}/checkout`);
            }}
            aria-label={`Buy ${course.title} for ${formatRupiahShort(course.price!)}`}
          >
            <span className="t-label-sm">{formatRupiahShort(course.price!)}</span>
          </button>
        )}
      </div>
    </article>
  );
}

/** Recommended for you — three catalog suggestions. */
export function RecommendedSection({ personalized = true }: { personalized?: boolean }) {
  const progress = useProgressState();
  const enrolled = new Set(enrolledCoursesOf(progress).map(({ id }) => id));
  const { profile } = settingsOf(progress);
  const navigate = useNavigate();
  const toast = useToast();

  return (
    <section className="recommended" aria-labelledby="rec-title">
      <div className="recommended__header">
        <h2 id="rec-title" className="t-h4">
          {personalized ? 'Recommended for you' : 'Explore courses'}
        </h2>
        <p className="t-body-sm c-secondary">{personalized ? 'Based on the courses you are taking' : 'Courses from the Naluree catalog'}</p>
      </div>
      <div className="recommended__cards">
        {(personalized ? recommended : [...recommended].sort((a, b) => a.title.localeCompare(b.title))).map((c) => (
          <RecommendedCard
            key={c.id}
            course={c}
            enrolled={enrolled.has(c.id)}
            onEnroll={() => {
              const order = progressActions.placeCatalogOrder(c.id, { kind: 'free', provider: 'Free' }, { name: profile.fullName, email: profile.email }, false);
              if (order) navigate(`/catalog/${c.id}/checkout/success?order=${encodeURIComponent(order.id)}`);
              else toast('Could not enroll. Try opening the course details.');
            }}
          />
        ))}
      </div>
    </section>
  );
}
