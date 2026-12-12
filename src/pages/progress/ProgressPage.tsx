import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Dropdown, DropdownField, Icon, LayeredCard, Modal, useToast } from '../../components/ui';
import { assignments } from '../../data/assignments';
import { getCourseDetail } from '../../data/courseDetail';
import { continueLearning, demoNow } from '../../data/dashboard';
import { dailyGoalOptions, lastStudiedSeed, learningTimeSeed, progressQuizSeed, progressRecommendations, weeklyGoalOptions } from '../../data/progress';
import { quizzes, seedResults } from '../../data/quizzes';
import { icons, images, type IconName } from '../../lib/assets';
import { toneOf } from '../../lib/courseTone';
import { formatMinutes, formatMonthDay } from '../../lib/format';
import { enrolledCoursesOf, learningGoalOf, lessonKey, progressActions, useProgressState, withProgress, type LearningGoal } from '../../lib/progressStore';
import './progress.css';

const dayMs = 24 * 60 * 60 * 1000;
const periods = { week: 'This week', month: 'This month' } as const;
type Period = keyof typeof periods;

const weekStart = new Date(demoNow.getFullYear(), demoNow.getMonth(), demoNow.getDate() - (demoNow.getDay() + 6) % 7);
const monthStart = new Date(demoNow.getFullYear(), demoNow.getMonth(), 1);
const monthRange = `${formatMonthDay(monthStart)}–${demoNow.getDate()}`;
const average = (values: number[]) => values.length ? `${Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)}%` : '—';

const courseVisuals: Record<string, { cover: string; dot: IconName }> = {
  'data-visualization-tableau': { cover: images.continueMedia, dot: 'progressDotTableau' },
  'business-writing-essentials': { cover: images.courseBusinessWriting, dot: 'progressDotWriting' },
  'sql-for-analysts': { cover: images.courseSql, dot: 'progressDotSql' },
  'leadership-basics': { cover: images.courseLeadership, dot: 'progressDotLeadership' },
  'spanish-for-travelers': { cover: images.courseSpanish, dot: 'progressDotSpanish' },
  'ux-research-fundamentals': { cover: images.courseUxResearch, dot: 'progressDotUx' },
};
const recommendationImages: Record<string, string> = {
  'python-for-beginners': images.savedPythonBeginners,
  'product-management-101': images.savedProductManagement,
};

function GoalEditor({ goal, minutes, streak, close }: { goal: LearningGoal; minutes: number; streak: number; close: () => void }) {
  const [draft, setDraft] = useState(goal);
  const toast = useToast();
  return (
    <Modal open onClose={close} title={<span className="t-h4">Edit learning goal</span>} width={560} className="progress-goal-modal">
      <form onSubmit={(event) => {
        event.preventDefault();
        progressActions.saveLearningGoal(draft);
        close();
        toast('Learning goal saved');
      }}>
        <div className="progress-goal-modal__body">
          <p className="t-body c-secondary">Pick what counts as a good week and a good day.</p>
          <fieldset>
            <legend className="t-label">Weekly goal</legend>
            <div className="progress-goal-options">
              {weeklyGoalOptions.map((value) => (
                <label key={value} className="t-label-sm">
                  <input type="radio" name="weekly-goal" value={value} checked={value === draft.weeklyMinutes}
                    onChange={() => setDraft({ ...draft, weeklyMinutes: value })} />
                  <span>{formatMinutes(value)}</span>
                </label>
              ))}
            </div>
            <p className="t-body-sm c-secondary">Sets the Learning time bar on your Progress page. This week: {formatMinutes(minutes)} so far.</p>
          </fieldset>
          <div className="progress-goal-field">
            <label className="t-label" htmlFor="progress-daily-target">Daily target</label>
            <DropdownField id="progress-daily-target" label="Daily target" value={draft.dailyMinutes}
              onChange={(value) => setDraft({ ...draft, dailyMinutes: value })}
              options={dailyGoalOptions.map((value) => ({ value, label: `${value} minutes` }))} />
            <p className="t-body-sm c-secondary">Hitting it each day keeps your streak going. Current streak: {streak} days.</p>
          </div>
          <label className="progress-goal-switch">
            <span>
              <span className="t-label">Daily reminder</span>
              <span className="t-caption c-tertiary">19:00, only on days you haven’t hit your target</span>
            </span>
            <input type="checkbox" role="switch" aria-label="Daily reminder" checked={draft.reminder}
              onChange={(event) => setDraft({ ...draft, reminder: event.currentTarget.checked })} />
          </label>
        </div>
        <footer className="progress-goal-modal__footer">
          <button type="button" className="btn t-button" onClick={close}>Cancel</button>
          <button type="submit" className="btn btn--primary t-button">Save goal</button>
        </footer>
      </form>
    </Modal>
  );
}

export function ProgressPage() {
  const state = useProgressState();
  const goal = learningGoalOf(state);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const period: Period = params.get('period') === 'month' ? 'month' : 'week';
  const closeGoal = useCallback(() => navigate({ pathname: '/progress', search }, { replace: true }), [navigate, search]);
  const enrolled = enrolledCoursesOf(state);
  const study = Object.values(state.lessonActivity);
  const courses = enrolled.map((course) => {
    const detail = withProgress(getCourseDetail(course.id, enrolled)!, state);
    const activity = study.filter((entry) => entry.courseId === course.id);
    const studiedAt = new Date(Math.max((lastStudiedSeed[course.id] ?? course.lastOpened).getTime(), ...activity.map((entry) => entry.at)));
    return { ...detail, studiedAt, activity };
  }).sort((a, b) => Number(a.course.progress >= 100) - Number(b.course.progress >= 100) || b.studiedAt.getTime() - a.studiedAt.getTime());
  const empty = courses.length === 0;
  const completed = courses.filter(({ course }) => course.progress >= 100);
  const courseIds = new Set(enrolled.map(({ id }) => id));
  const lastActivity = courses.reduce<Date | null>((latest, { studiedAt }) => !latest || studiedAt > latest ? studiedAt : latest, null);
  const isToday = lastActivity?.toDateString() === demoNow.toDateString();

  const graded = assignments.flatMap((assignment) => {
    if (!courseIds.has(assignment.courseId)) return [];
    const record = state.assignments[assignment.id] ?? assignment.seed;
    if (!record.grade) return [];
    const score = record.grade.scores.reduce((total, points) => total + points, 0) / assignment.points * 100;
    return [{ score, late: record.submittedAt !== null && record.submittedAt > assignment.due, certificate: record.grade.certificate, courseId: assignment.courseId }];
  });
  const quizActivity = [
    ...progressQuizSeed,
    ...quizzes.flatMap((quiz) => {
      const key = lessonKey(quiz.courseId, quiz.lesson);
      const result = state.quizResults[key]?.at(-1) ?? seedResults[key];
      return result ? [{ key, title: quiz.title, score: result.score, at: result.submittedAt }] : [];
    }),
  ].filter((item) => courseIds.has(item.key.split('/')[0]) && item.at >= demoNow.getTime() - 7 * dayMs)
    .sort((a, b) => b.at - a.at);

  const minutesByPeriod = (range: Period) => {
    const start = range === 'week' ? weekStart : monthStart;
    return courses.map(({ course, activity }) => ({
      ...course,
      minutes: (learningTimeSeed.find(({ id }) => id === course.id)?.[range] ?? 0) +
        activity.reduce((minutes, item) => item.at >= start.getTime() ? minutes + item.minutes : minutes, 0),
    })).filter(({ minutes }) => minutes > 0).sort((a, b) => b.minutes - a.minutes);
  };
  const timeRows = minutesByPeriod(period);
  const total = timeRows.reduce((minutes, item) => minutes + item.minutes, 0);
  const weeklyMinutes = minutesByPeriod('week').reduce((minutes, item) => minutes + item.minutes, 0);
  const left = Math.max(0, goal.weeklyMinutes - weeklyMinutes);
  const recentCompletion = completed.map(({ course, studiedAt }) => course.completedOn ?? studiedAt).sort((a, b) => b.getTime() - a.getTime())[0];
  const late = graded.filter((item) => item.late).length;
  const stats = [
    { label: 'Courses completed', icon: 'progressStatAward', tone: 'yellow', value: empty ? '0' : `${completed.length} of ${courses.length}`,
      note: recentCompletion ? `certificate earned ${formatMonthDay(recentCompletion)}` : 'finish one to earn a certificate' },
    { label: 'Average progress', icon: 'progressStatChart', tone: 'blue', value: average(courses.map(({ course }) => course.progress)),
      note: empty ? 'starts after your first lesson' : `across your ${courses.length} courses` },
    { label: 'Quiz average', icon: 'progressStatQuiz', tone: 'lime', value: average(quizActivity.map(({ score }) => score)),
      note: quizActivity.length ? `${quizActivity.length} ${quizActivity.length === 1 ? 'quiz' : 'quizzes'} in the last 7 days` : 'no quizzes yet' },
    { label: 'Assignment average', icon: 'progressStatAssignment', tone: 'pink', value: average(graded.map(({ score }) => score)),
      note: graded.length ? `${graded.length} graded, ${late || 'none'} late` : 'no graded work yet' },
  ] satisfies { label: string; icon: IconName; tone: string; value: string; note: string }[];

  const nextMilestone = courses.filter(({ course }) => course.progress < 100)
    .map(({ course, completedLessons }) => ({ title: course.title, left: course.lessons - completedLessons }))
    .sort((a, b) => a.left - b.left)[0];
  const milestones: { title: string; note: string; icon: IconName; tone: string }[] = empty ? [
    { title: 'Join your first course', note: 'Next', icon: 'progressMilestoneFlag', tone: 'teal' },
    { title: 'Finish your first lesson', note: 'After that', icon: 'progressMilestonePlay', tone: 'violet' },
  ] : [
    ...(nextMilestone ? [{ title: `${nextMilestone.left} ${nextMilestone.left === 1 ? 'lesson' : 'lessons'} left in ${nextMilestone.title}`,
      note: 'Next', icon: 'progressMilestoneFlag' as const, tone: 'teal' }] : []),
    ...quizActivity.slice(0, 2).map((item) => ({
      title: item.key.startsWith('data-visualization') ? `Passed ${item.title} with ${item.score}%`.replace(/^Passed/, item.score >= 70 ? 'Passed' : 'Scored on') : `${item.title}, ${item.score}%`,
      note: formatMonthDay(new Date(item.at)), icon: item.key.startsWith('data-visualization') ? 'progressMilestoneQuizCyan' as const : 'progressMilestoneQuizViolet' as const,
      tone: item.key.startsWith('data-visualization') ? 'cyan' : 'violet',
    })),
    ...completed.slice(0, 1).map(({ course, studiedAt }) => ({
      title: `Completed ${course.title}`, note: formatMonthDay(course.completedOn ?? studiedAt), icon: 'progressMilestoneAward' as const, tone: 'pink',
    })),
  ];

  return (
    <PageFrame topBar={<TopBar crumbs={[{ label: 'Progress' }, { label: 'Overview' }]} />}>
      <div className={`progress-page ${period === 'month' ? 'progress-page--month' : ''}`}>
        <header className="progress-heading">
          <h1 className="t-h3">Progress</h1>
          <p className="t-body-sm c-secondary">
            {empty ? 'Join a course to start tracking your progress' : `${courses.length} ${courses.length === 1 ? 'course' : 'courses'} · ${completed.length} completed${lastActivity ? ` · last activity ${isToday ? `today at ${lastActivity.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : formatMonthDay(lastActivity)}` : ''}`}
          </p>
        </header>

        <dl className="progress-summary">
          {stats.map((stat) => (
            <div className="progress-summary__item" key={stat.label}>
              <span className={`progress-chip progress-chip--${stat.tone}`}><Icon name={stat.icon} size={20} /></span>
              <div>
                <dt className="t-caption c-tertiary">{stat.label}</dt>
                <dd className="t-h4">{stat.value}</dd>
                <dd className="t-caption c-secondary">{stat.note}</dd>
              </div>
            </div>
          ))}
        </dl>

        <div className="progress-layout">
          <section className="progress-courses" aria-labelledby="progress-courses-title">
            <header className="progress-courses__head">
              <h2 id="progress-courses-title" className="t-h5">Your courses</h2>
              <p className="t-body-sm c-secondary">{empty ? 'You haven’t joined a course yet. Popular ones to start with:' : 'Sorted by last activity'}</p>
            </header>
            {empty ? (
              <>
                <ul>
                  {progressRecommendations.map((course) => (
                    <li className="progress-course progress-course--empty" key={course.id}>
                      <div className="progress-course__cover"><img src={recommendationImages[course.id] ?? courseVisuals[course.id]?.cover ?? course.cover ?? undefined} alt="" /></div>
                      <div className="progress-course__info">
                        <span className="t-label">{course.title}</span>
                        <span className="t-caption c-tertiary">{course.meta}</span>
                      </div>
                      <Link className="btn t-button progress-course__action" to={`/catalog/${course.id}`}>View course</Link>
                    </li>
                  ))}
                </ul>
                <footer className="progress-courses__footer">
                  <span className="t-body-sm c-secondary">128 courses across 6 categories</span>
                  <Link to="/catalog" className="btn btn--primary t-button">Browse catalog <Icon name="arrowRightWhite" /></Link>
                </footer>
              </>
            ) : (
              <ul>
                {courses.map(({ course, completedLessons, studiedAt }) => {
                  const finished = course.progress >= 100;
                  const visual = courseVisuals[course.id];
                  const certificate = graded.find((item) => item.courseId === course.id && item.certificate)?.certificate;
                  const next = Math.min(completedLessons + 1, course.lessons);
                  const target = finished ? `/certificates/${certificate?.id ?? course.id}` : `/courses/${course.id}/lessons/${next}`;
                  return (
                    <li className="progress-course" key={course.id}>
                      <div className="progress-course__cover"><img src={visual?.cover ?? course.cover} alt="" /></div>
                      <div className="progress-course__info">
                        <span className="t-label">{course.title}</span>
                        <span className="t-caption c-tertiary">
                          {course.instructor} · {finished ? `Completed ${formatMonthDay(course.completedOn ?? studiedAt)}` : `Lesson ${completedLessons} of ${course.lessons}`}
                        </span>
                      </div>
                      <div className="progress-course__meter">
                        <div className="progress-course__track" role="progressbar" aria-label={`${course.title} progress`} aria-valuenow={course.progress} aria-valuemin={0} aria-valuemax={100}>
                          <span style={{ width: `${course.progress}%`, backgroundColor: toneOf(course.id).solid, backgroundImage: `url("${icons.progressHatch}")` }} />
                        </div>
                        <span className="t-label-sm" aria-hidden="true">{course.progress}%</span>
                      </div>
                      <Link className="btn t-button progress-course__action" to={target} aria-label={`${finished ? 'Certificate for' : 'Resume'} ${course.title}`}>
                        <Icon name={finished ? 'progressCertificate' : 'progressResume'} />
                        {finished ? 'Certificate' : 'Resume'}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <aside className="progress-side">
            <LayeredCard className="progress-time" footer={
              <>
                <Icon name="progressFlashlight" size={14} />
                <p className="t-body-sm c-secondary">
                  {period === 'week'
                    ? left ? `${formatMinutes(left)} to go for your ${formatMinutes(goal.weeklyMinutes)} weekly goal` : 'Weekly goal reached'
                    : `Averaging ${formatMinutes(Math.round(total * 7 / demoNow.getDate()))} a week · goal ${formatMinutes(goal.weeklyMinutes)}`}
                </p>
                <Link className="t-label-sm c-link" to={{ pathname: '/progress/goal', search }}>Edit goal</Link>
              </>
            }>
              <div className="progress-time__header">
                <h2 className="t-h5">Learning time</h2>
                <Dropdown align="right" label="Learning time period"
                  renderTrigger={(props) => <button {...props} className="chip-btn t-label">
                    {period === 'week' && <Icon name="asgsFilterCalendar" />}
                    {periods[period]} <Icon name="chevronDown" />
                  </button>}
                  items={(Object.keys(periods) as Period[]).map((value) => ({
                    label: periods[value], checked: period === value,
                    onSelect: () => setParams((previous) => {
                      const updated = new URLSearchParams(previous);
                      if (value === 'month') updated.set('period', value);
                      else updated.delete('period');
                      return updated;
                    }),
                  }))}
                />
              </div>
              <div className="progress-time__total">
                <span className="t-h4">{period === 'month' && total >= 60 && total % 60 < 10 && total % 60 !== 0 ? `${Math.floor(total / 60)}h 0${total % 60}m` : formatMinutes(total)}</span>
                <span className="t-body-sm c-secondary">{period === 'week' ? 'this week' : monthRange} · goal {formatMinutes(goal.weeklyMinutes)}{period === 'month' ? ' a week' : ''}</span>
              </div>
              <div className="progress-time__bar" aria-hidden="true">
                {timeRows.map(({ id, minutes }) => <span key={id} style={{ flexGrow: minutes, background: toneOf(id).solid }} />)}
              </div>
              {timeRows.length === 0 ? (
                <p className="t-body-sm c-secondary">Time per course shows up here after your first lesson.</p>
              ) : (
                <ul className="progress-time__list">
                  {timeRows.map(({ id, title, minutes }) => (
                    <li key={id}>
                      {courseVisuals[id] ? <Icon name={courseVisuals[id].dot} size={8} /> : <span className="progress-time__dot" style={{ background: toneOf(id).solid }} />}
                      <span className="t-body-sm c-secondary">{title}</span>
                      <span className="t-label-sm">{formatMinutes(minutes)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </LayeredCard>

            <section className="progress-milestones">
              <h2 className="t-h5">Milestones</h2>
              <ul>
                {milestones.map(({ title, note, icon, tone }) => (
                  <li key={title}>
                    <span className={`progress-chip progress-chip--${tone}`}><Icon name={icon} /></span>
                    <div><p className="t-label">{title}</p><p className="t-caption c-tertiary">{note}</p></div>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      </div>
      {pathname === '/progress/goal' && <GoalEditor goal={goal} minutes={weeklyMinutes} streak={empty ? 0 : continueLearning.streakDays} close={closeGoal} />}
    </PageFrame>
  );
}
