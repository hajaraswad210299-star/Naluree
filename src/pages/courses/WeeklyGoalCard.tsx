import { useNavigate } from 'react-router-dom';
import { Divider, Dropdown, Icon } from '../../components/ui';
import { weeklyGoal } from '../../data/courses';
import { formatMinutes } from '../../lib/format';
import { icons, type IconName } from '../../lib/assets';
import { learningGoalOf, useProgressState } from '../../lib/progressStore';

/** Card / This week (Courses variant) — weekly goal progress and enrolment counts. */
export function WeeklyGoalCard({ counts }: { counts: { enrolled: number; inProgress: number; completed: number } }) {
  const navigate = useNavigate();
  const { weeklyMinutes } = learningGoalOf(useProgressState());
  const pct = Math.round((weeklyGoal.minutesDone / weeklyMinutes) * 100);
  const onTrack = pct >= Math.round(((7 - weeklyGoal.daysLeft) / 7) * 100) - 10;

  const countItems: { value: number; label: string; dot: IconName }[] = [
    { value: counts.enrolled, label: 'Enrolled', dot: 'countDotEnrolled' },
    { value: counts.inProgress, label: 'In progress', dot: 'countDotInProgress' },
    { value: counts.completed, label: 'Completed', dot: 'countDotCompleted' },
  ];

  return (
    <section className="layered goal-card" aria-labelledby="goal-title">
      <div className="layered__inner">
        <div className="goal-card__header">
          <div className="goal-card__title">
            <h2 id="goal-title" className="t-h5">
              This week
            </h2>
            <span className="info-tip" tabIndex={0} aria-label="About this card">
              <Icon name="info" size={14} />
              <span className="info-tip__bubble t-caption" role="tooltip">
                Minutes you learned this week across all courses, against your weekly goal.
              </span>
            </span>
          </div>
          <Dropdown
            align="right"
            label="Weekly goal options"
            renderTrigger={(p) => (
              <button {...p} className="icon-btn" aria-label="Weekly goal options">
                <Icon name="moreHorizontal" />
              </button>
            )}
            items={[
              { label: 'Edit weekly goal', onSelect: () => navigate('/progress/goal') },
              { label: 'View progress', onSelect: () => navigate('/progress') },
            ]}
          />
        </div>

        <div className="goal-card__goal">
          <span className="t-label c-primary goal-card__goal-label">Weekly learning goal</span>
          <span className="t-body-sm c-secondary nowrap">
            {formatMinutes(weeklyGoal.minutesDone)} / {formatMinutes(weeklyMinutes)}
          </span>
          <span className="t-h5 nowrap">{pct}%</span>
        </div>

        <div className="goal-card__ticks" role="progressbar" aria-valuenow={Math.min(pct, 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Weekly goal progress">
          {weeklyMinutes === weeklyGoal.minutesGoal ? (
            <img src={icons.goalTickTrack} width={370} height={26} alt="" />
          ) : (
            <span className="goal-card__track"><span style={{ width: `${Math.min(pct, 100)}%` }} /></span>
          )}
        </div>

        <span className="t-caption c-tertiary">
          {weeklyGoal.rangeLabel} · {weeklyGoal.daysLeft} days left
        </span>

        <Divider />

        <div className="goal-card__counts">
          {countItems.map((c) => (
            <div key={c.label} className="goal-card__count">
              <span className="t-h4">{c.value}</span>
              <span className="goal-card__count-label">
                <Icon name={c.dot} size={6} />
                <span className="t-caption c-secondary">{c.label}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="layered__footer">
        <span className="t-body-sm c-secondary" style={{ flex: 1 }}>
          Last activity: {weeklyGoal.lastActivity}
        </span>
        <span className={`status-badge t-label-sm ${onTrack ? '' : 'status-badge--warn'}`}>{onTrack ? 'On track' : 'Behind'}</span>
      </div>
    </section>
  );
}
