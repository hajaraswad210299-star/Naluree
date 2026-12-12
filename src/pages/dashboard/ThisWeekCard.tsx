import { useState } from 'react';
import { DeltaBadge, LayeredCard } from '../../components/ui';
import { continueLearning, thisWeek } from '../../data/dashboard';
import { icons } from '../../lib/assets';
import { formatMinutes } from '../../lib/format';
import { learningGoalOf, useProgressState } from '../../lib/progressStore';

// Geometry of "Block / Week Bars" in the kit: 318 × 128 plot, 24px bars every 45.43px.
const PLOT_H = 128;
const BAR_W = 24;
const FIRST_X = 10.71;
const STEP_X = 45.43;
const MAX_MINUTES = 60; // full track height
const pxPerMinute = PLOT_H / MAX_MINUTES;
const TODAY_BAR_H = 32; // native height of the hatched "today" bar asset
const TOOLTIP_H = 28;
const POINTER_H = 6;

/** Card / This week — minutes learned per day vs. the daily target. */
export function ThisWeekCard() {
  const { days, deltaLabel } = thisWeek;
  const { dailyMinutes: dailyTargetMinutes } = learningGoalOf(useProgressState());
  const todayIndex = days.findIndex((d) => d.isToday);
  const [hovered, setHovered] = useState<number | null>(null);

  const total = days.reduce((sum, d) => sum + (d.minutes ?? 0), 0);
  const targetY = PLOT_H - Math.round(dailyTargetMinutes * pxPerMinute);
  const today = days[todayIndex];
  const toGo = Math.max(dailyTargetMinutes - (today?.minutes ?? 0), 0);

  const shown = hovered ?? todayIndex;
  const shownDay = days[shown];
  const showTooltip = shownDay && shownDay.minutes !== null;
  const barTop = (i: number) => {
    const d = days[i];
    if (d.isToday) return PLOT_H - TODAY_BAR_H;
    return PLOT_H - Math.round((d.minutes ?? 0) * pxPerMinute);
  };
  // Today anchors on its target marker, other days on the top of their bar.
  const anchorY = shownDay?.isToday ? targetY - 5 : barTop(shown);
  const pointerTop = anchorY - 2 - POINTER_H;
  const colCenter = (i: number) => FIRST_X + i * STEP_X + BAR_W / 2;

  return (
    <LayeredCard title="This week" className="week">
      <div className="summary-row">
        <div className="summary-row__value">
          <span className="t-h3">{formatMinutes(total)}</span>
          <span className="t-body-sm c-secondary">this week</span>
        </div>
        <DeltaBadge>{deltaLabel}</DeltaBadge>
      </div>

      <div className="week__plot" onMouseLeave={() => setHovered(null)}>
        <img className="week__target" src={icons.weekDailyTarget} width={318} height={1} alt="" style={{ top: targetY - 1 }} />
        {days.map((d, i) => {
          const left = FIRST_X + i * STEP_X;
          const label = d.minutes === null ? `${d.day}: no activity yet` : `${d.day}: ${formatMinutes(d.minutes)}`;
          return (
            <button
              key={d.day}
              className={`week__col ${hovered === i ? 'is-hovered' : ''}`}
              style={{ left: left - (STEP_X - BAR_W) / 2, width: STEP_X }}
              onMouseEnter={() => setHovered(i)}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
              aria-label={label}
            >
              <span className="week__track" />
              {d.isToday ? (
                <img className="week__bar week__bar--today" src={icons.weekBarToday} width={24} height={32} alt="" />
              ) : d.minutes !== null ? (
                <span className="week__bar" style={{ height: Math.round(d.minutes * pxPerMinute), background: d.color }} />
              ) : null}
            </button>
          );
        })}
        {todayIndex >= 0 && (
          <img
            className="week__marker"
            src={icons.weekMarker}
            width={10}
            height={10}
            alt=""
            style={{ left: colCenter(todayIndex) - 5, top: targetY - 5 }}
          />
        )}
        {showTooltip && (
          <>
            <div
              className="week__tooltip"
              style={{ left: colCenter(shown), top: pointerTop - TOOLTIP_H }}
              role="tooltip"
            >
              <span className="t-caption week__tooltip-label">{shownDay.isToday ? 'Today' : shownDay.day}</span>
              <span className="t-label-sm">{formatMinutes(shownDay.minutes ?? 0)}</span>
            </div>
            <img
              className="week__pointer"
              src={icons.tooltipPointer}
              width={8.66}
              height={4.5}
              alt=""
              style={{ left: colCenter(shown) - 4.33, top: pointerTop }}
            />
          </>
        )}
      </div>

      <div className="week__days">
        {days.map((d, i) => (
          <span
            key={d.day}
            className={`week__day ${d.isToday ? 't-label-sm c-primary' : 't-caption'} ${d.minutes === null ? 'is-future' : ''} ${hovered === i ? 'is-hovered' : ''}`}
            style={{ left: colCenter(i) }}
          >
            {d.day}
          </span>
        ))}
      </div>

      <div className="week__legend">
        <img src={icons.weekTargetLegend} width={16} height={1} alt="" />
        <span className="t-caption c-tertiary">{dailyTargetMinutes} min daily target</span>
      </div>

      <p className="t-caption c-secondary">
        Today: {today?.minutes ?? 0} of {dailyTargetMinutes} min
        {toGo > 0
          ? `, ${toGo} more minutes keeps your ${continueLearning.streakDays}-day streak`
          : ` — daily target reached, your ${continueLearning.streakDays}-day streak is safe`}
      </p>
    </LayeredCard>
  );
}
