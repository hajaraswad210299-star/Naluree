import { PageFrame, TopBar } from '../../components/AppShell';
import { continueLearning, demoNow, todayItems } from '../../data/dashboard';
import { isGettingStarted, settingsOf, useProgressState } from '../../lib/progressStore';
import { GettingStarted } from './GettingStarted';
import { formatLongDate, formatShortDate, greetingFor } from '../../lib/format';
import { ContinueLearningCard } from './ContinueLearningCard';
import { MyCoursesCard } from './MyCoursesCard';
import { QuizResultsCard } from './QuizResultsCard';
import { RecommendedSection } from './RecommendedSection';
import { ThisWeekCard } from './ThisWeekCard';
import { TodayCard } from './TodayCard';
import './dashboard.css';

export function DashboardPage() {
  const progress = useProgressState();
  const { profile, privacy } = settingsOf(progress);
  const now = demoNow;
  const live = todayItems.find((t) => t.kind === 'live');
  const liveTime = live?.meta.split(' ')[0];
  const assignmentsDue = 3;

  return (
    <PageFrame topBar={<TopBar crumbs={[{ label: 'Learning' }, { label: 'Dashboard' }]} date={formatLongDate(now)} />}>
      {isGettingStarted(progress) ? (
        <GettingStarted />
      ) : (
      <div className="dashboard">
        <header className="dashboard__greeting">
          <h1 className="t-h3">
            {greetingFor(now)}, {profile.displayName}
          </h1>
          <p className="t-body-sm c-secondary">
            {live ? `A live Q&A at ${liveTime} today and ` : ''}
            {assignmentsDue} assignments due in the next 7 days.
          </p>
        </header>

        <div className="dashboard__focus">
          <ContinueLearningCard key={continueLearning.courseId} />
          <TodayCard dateLabel={formatShortDate(now)} />
        </div>

        <div className="dashboard__insights">
          <ThisWeekCard />
          <MyCoursesCard />
          <QuizResultsCard />
        </div>

        <RecommendedSection personalized={privacy.personalized} />
      </div>
      )}
    </PageFrame>
  );
}
