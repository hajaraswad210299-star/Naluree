import { Link } from 'react-router-dom';
import { Divider, Icon } from '../../components/ui';
import { todayItems, upcomingSummary, type TodayItemKind } from '../../data/dashboard';

const kindStyle: Record<TodayItemKind, string> = {
  live: 'today-item--live',
  'assignment-soon': 'today-item--soon',
  assignment: 'today-item--later',
};

/** Card / Today — agenda for the day with a link to the calendar. */
export function TodayCard({ dateLabel }: { dateLabel: string }) {
  return (
    <section className="layered layered--lg today" aria-labelledby="today-title">
      <div className="layered__inner">
        <div className="today__header">
          <h2 id="today-title" className="t-h5">
            Today
          </h2>
          <span className="t-caption c-tertiary">{dateLabel}</span>
        </div>
        {todayItems.map((item, i) => (
          <div key={item.id} className="today__row">
            {i > 0 && <Divider />}
            <Link to={item.href} className={`today-item ${kindStyle[item.kind]}`}>
              <span className="today-item__type" />
              <span className="today-item__stack">
                <span className="t-label c-primary truncate">{item.title}</span>
                <span className="t-caption c-tertiary truncate">{item.meta}</span>
              </span>
              <span className="today-item__timing t-caption">{item.timing}</span>
            </Link>
          </div>
        ))}
      </div>
      <div className="layered__footer">
        <span className="t-body-sm c-secondary today__summary">{upcomingSummary}</span>
        <Link to="/calendar" className="link-sm">
          <span className="t-label-sm">Calendar</span>
          <Icon name="arrowRightLink" size={14} />
        </Link>
      </div>
    </section>
  );
}
