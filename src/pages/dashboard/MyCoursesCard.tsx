import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Divider, Icon, LayeredCard } from '../../components/ui';
import { myCourses } from '../../data/dashboard';
import { icons, type IconName } from '../../lib/assets';

type Key = (typeof myCourses.rows)[number]['key'];

// Block / Course Status — segment geometry from the kit (318px bar, 4px gaps).
const segments: Record<Key, { left: number; width: number; icon: IconName; dot: IconName }> = {
  'in-progress': { left: 0, width: 172, icon: 'segmentInProgress', dot: 'dotInProgress' },
  completed: { left: 176, width: 34, icon: 'segmentCompleted', dot: 'dotCompleted' },
  saved: { left: 214, width: 103, icon: 'segmentSaved', dot: 'dotSaved' },
};

/** Card / My courses — enrolment breakdown with a link to the Courses page. */
export function MyCoursesCard() {
  const [hovered, setHovered] = useState<Key | null>(null);

  return (
    <LayeredCard title="My courses" className="courses-card">
      <div className="summary-row__value">
        <span className="t-h3">{myCourses.enrolled}</span>
        <span className="t-body-sm c-secondary">enrolled · {myCourses.saved} saved</span>
      </div>

      <div className="segbar" role="img" aria-label={myCourses.rows.map((r) => `${r.label}: ${r.count}`).join(', ')}>
        {myCourses.rows.map((r) => {
          const s = segments[r.key];
          return (
            <img
              key={r.key}
              src={icons[s.icon]}
              width={s.width}
              height={14}
              alt=""
              className={`segbar__seg ${hovered && hovered !== r.key ? 'is-dim' : ''}`}
              style={{ left: s.left }}
            />
          );
        })}
      </div>

      <div className="legend">
        {myCourses.rows.map((r, i) => (
          <div key={r.key}>
            {i > 0 && <Divider />}
            <Link
              to={`/courses?status=${r.key}`}
              className="legend__row"
              onMouseEnter={() => setHovered(r.key)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(r.key)}
              onBlur={() => setHovered(null)}
            >
              <Icon name={segments[r.key].dot} size={10} />
              <span className="t-body-sm c-primary legend__label">{r.label}</span>
              <span className="t-body-sm c-secondary nowrap">
                {r.count} {r.count === 1 ? 'course' : 'courses'}
              </span>
            </Link>
          </div>
        ))}
      </div>

      <Link to="/courses" className="btn courses-card__cta">
        <span className="t-button">Go to courses</span>
        <Icon name="arrowRight" />
      </Link>
    </LayeredCard>
  );
}
