import { Link } from 'react-router-dom';
import { DeltaBadge, Divider, LayeredCard } from '../../components/ui';
import { quizResults } from '../../data/dashboard';

const MINI_BAR_W = 48;

/** Card / Quiz results — average score and the most recent quizzes. */
export function QuizResultsCard() {
  return (
    <LayeredCard
      title="Quiz results"
      className="quiz-card"
      footer={<span className="t-body-sm c-secondary">Scores from the last 7 days</span>}
    >
      <div className="summary-row">
        <div className="summary-row__value">
          <span className="t-h3">{quizResults.average}%</span>
          <span className="t-body-sm c-secondary">average score</span>
        </div>
        <DeltaBadge>{quizResults.deltaLabel}</DeltaBadge>
      </div>

      <div className="quiz-list">
        {quizResults.items.map((q, i) => (
          <div key={q.id}>
            {i > 0 && <Divider />}
            <Link to={`/progress?quiz=${q.id}`} className={`quiz-row quiz-row--${q.tone}`}>
              <span className="quiz-row__score t-label-sm">{q.score}%</span>
              <span className="quiz-row__stack">
                <span className="t-label c-primary truncate">{q.title}</span>
                <span className="t-caption c-tertiary truncate">{q.meta}</span>
              </span>
              <span className="quiz-row__bar" aria-hidden>
                <span style={{ width: Math.round((q.score / 100) * MINI_BAR_W) }} />
              </span>
            </Link>
          </div>
        ))}
      </div>
    </LayeredCard>
  );
}
