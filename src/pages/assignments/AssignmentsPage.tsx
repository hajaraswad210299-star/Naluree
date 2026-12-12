import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Dropdown, Icon, LayeredCard } from '../../components/ui';
import { assignments, type AssignmentDef, type AssignmentState } from '../../data/assignments';
import { enrolledCourses } from '../../data/courses';
import { demoNow } from '../../data/dashboard';
import type { IconName } from '../../lib/assets';
import { toneOf } from '../../lib/courseTone';
import { useProgressState } from '../../lib/progressStore';
import '../courses/courses.css';
import '../course-home/course-home.css';
import '../assignment/assignment.css';
import './assignments.css';

/* ---------------- Model ---------------- */

type Phase = 'not-started' | 'in-progress' | 'overdue' | 'submitted' | 'graded';
type Item = {
  def: AssignmentDef;
  state: AssignmentState;
  phase: Phase;
  courseTitle: string;
  /** Score as a share of the points, 0–1. Graded items only. */
  score: number | null;
};

type Tab = 'upcoming' | 'awaiting' | 'graded' | 'all';
type Sort = 'due' | 'sent' | 'graded' | 'course' | 'points';

const tabs: { key: Tab; label: string }[] = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'awaiting', label: 'Awaiting grade' },
  { key: 'graded', label: 'Graded' },
  { key: 'all', label: 'All' },
];
const sortLabels: Record<Sort, string> = {
  due: 'Due date',
  sent: 'Date sent',
  graded: 'Date graded',
  course: 'Course',
  points: 'Points',
};
const defaultSort: Record<Tab, Sort> = { upcoming: 'due', awaiting: 'sent', graded: 'graded', all: 'due' };

const DAY = 86_400_000;
const RECENT_DAYS = 10;
const startOfDay = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
const daysBetween = (from: number, to: number) => Math.round((startOfDay(to) - startOfDay(from)) / DAY);
const wd = (t: number) => new Date(t).toLocaleDateString('en-US', { weekday: 'short' });
const md = (t: number) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const hm = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
/** "Memo rewrite: plain language" → "Memo rewrite" */
const shortTitle = (title: string) => title.split(':')[0];

function toItem(def: AssignmentDef, state: AssignmentState, now: number): Item {
  const courseTitle = enrolledCourses.find((c) => c.id === def.courseId)?.title ?? 'Course';
  let phase: Phase;
  if (state.status === 'graded') phase = 'graded';
  else if (state.status === 'submitted') phase = 'submitted';
  else if (def.due < now) phase = 'overdue';
  else phase = state.file || state.note || state.savedAt ? 'in-progress' : 'not-started';
  const score = state.grade ? state.grade.scores.reduce((a, b) => a + b, 0) / def.points : null;
  return { def, state, phase, courseTitle, score };
}

const isOpen = (i: Item) => i.phase === 'not-started' || i.phase === 'in-progress' || i.phase === 'overdue';
const sentAt = (i: Item) => i.state.submittedAt ?? 0;
const gradedAt = (i: Item) => i.state.grade?.gradedAt ?? 0;
/** The date a row is filed under: due date while open, then when it was sent or graded. */
const tileDate = (i: Item) => (i.phase === 'graded' ? gradedAt(i) : i.phase === 'submitted' ? sentAt(i) : i.def.due);

function sortItems(list: Item[], sort: Sort) {
  const by: Record<Sort, (a: Item, b: Item) => number> = {
    due: (a, b) => a.def.due - b.def.due,
    sent: (a, b) => sentAt(b) - sentAt(a),
    graded: (a, b) => gradedAt(b) - gradedAt(a) || sentAt(b) - sentAt(a),
    course: (a, b) => a.courseTitle.localeCompare(b.courseTitle) || a.def.due - b.def.due,
    points: (a, b) => b.def.points - a.def.points || a.def.due - b.def.due,
  };
  return [...list].sort(by[sort]);
}

/* ---------------- Page ---------------- */

export function AssignmentsPage() {
  const store = useProgressState();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const now = demoNow.getTime();

  const tab = (tabs.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'upcoming') as Tab;
  const sort = ((params.get('sort') as Sort | null) && params.get('sort')! in sortLabels ? params.get('sort') : defaultSort[tab]) as Sort;
  const courseFilter = params.get('course');

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };
  const selectTab = (t: Tab) => {
    const next = new URLSearchParams(params);
    if (t === 'upcoming') next.delete('tab');
    else next.set('tab', t);
    next.delete('sort'); // each tab has its own natural order
    setParams(next, { replace: true });
  };

  // Everything published so far, with what the student has done on each.
  const items = useMemo(
    () =>
      assignments
        .filter((d) => (d.listFrom ?? 0) <= now)
        .map((d) => toItem(d, store.assignments[d.id] ?? d.seed, now)),
    [store.assignments, now],
  );

  const open = items.filter(isOpen);
  const overdue = open.filter((i) => i.phase === 'overdue');
  const dueWeek = sortItems(
    open.filter((i) => i.phase !== 'overdue' && i.def.due - now <= 7 * DAY),
    'due',
  );
  const awaiting = sortItems(
    items.filter((i) => i.phase === 'submitted'),
    'sent',
  );
  const graded = sortItems(
    items.filter((i) => i.phase === 'graded'),
    'graded',
  );
  const average = graded.length ? graded.reduce((s, i) => s + (i.score ?? 0), 0) / graded.length : 0;
  const openCourses = new Set(items.filter((i) => i.phase !== 'graded').map((i) => i.def.courseId)).size;

  // What the tabs and lists show: filtered by course and search.
  const q = query.trim().toLowerCase();
  const visible = items.filter(
    (i) =>
      (!courseFilter || i.def.courseId === courseFilter) &&
      (!q || i.def.title.toLowerCase().includes(q) || i.courseTitle.toLowerCase().includes(q)),
  );
  const counts: Record<Tab, number> = {
    upcoming: visible.filter(isOpen).length,
    awaiting: visible.filter((i) => i.phase === 'submitted').length,
    graded: visible.filter((i) => i.phase === 'graded').length,
    all: visible.length,
  };

  const sections = buildSections(tab, visible, sort, now);
  const courseOptions = enrolledCourses.filter((c) => items.some((i) => i.def.courseId === c.id));
  const courseName = courseOptions.find((c) => c.id === courseFilter)?.title;
  const filtered = Boolean(courseFilter || q);

  const open7 = (t: number) => sortItems(open.filter((i) => daysBetween(t, i.def.due) === 0), 'due');
  const go = (i: Item) => navigate(`/assignments/${i.def.id}`, { state: { from: 'assignments' } });

  const topBar = (
    <TopBar
      crumbs={[{ label: 'Learning' }, { label: 'Assignments' }]}
      actions={
        <label className="search-field">
          <Icon name="searchInput" />
          <input
            className="t-body"
            type="search"
            placeholder="Search assignments"
            aria-label="Search assignments"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      }
    />
  );

  return (
    <PageFrame topBar={topBar}>
      <div className="asgs-page">
        <header className="asgs-head">
          <div className="asgs-head__text">
            <h1 className="t-h3 c-primary">Assignments</h1>
            <p className="t-body-sm c-secondary">
              {dueWeek.length} due in the next 7 days · {overdue.length ? `${overdue.length} overdue` : 'nothing overdue'} · across{' '}
              {openCourses} {openCourses === 1 ? 'course' : 'courses'}
            </p>
          </div>
          <div className="asgs-head__filters">
            <Dropdown
              align="right"
              label="Course"
              renderTrigger={(p) => (
                <button {...p} className="chip-btn">
                  <Icon name="asgsFilterCalendar" />
                  <span className="t-label">Course: {courseName ?? 'All'}</span>
                  <Icon name="chevronDown" />
                </button>
              )}
              items={[
                { label: 'All', checked: !courseFilter, onSelect: () => setParam('course', null) },
                ...courseOptions.map((c) => ({
                  label: c.title,
                  checked: courseFilter === c.id,
                  onSelect: () => setParam('course', c.id),
                })),
              ]}
            />
            <Dropdown
              align="right"
              label="Sort"
              renderTrigger={(p) => (
                <button {...p} className="chip-btn">
                  <Icon name="asgsFilterCalendar" />
                  <span className="t-label">Sort: {sortLabels[sort]}</span>
                  <Icon name="chevronDown" />
                </button>
              )}
              items={(Object.keys(sortLabels) as Sort[]).map((s) => ({
                label: sortLabels[s],
                checked: sort === s,
                onSelect: () => setParam('sort', s === defaultSort[tab] ? null : s),
              }))}
            />
          </div>
        </header>

        <div className="asgs-summary">
          <SummaryCard
            icon="asgsSumDue"
            tone="yellow"
            label="Due this week"
            value={dueWeek.length}
            sub={dueWeek[0] ? `next: ${relDay(dueWeek[0].def.due, now)}, ${hm(dueWeek[0].def.due)}` : 'nothing due'}
            onClick={() => selectTab('upcoming')}
          />
          <SummaryCard
            icon="asgsSumAwaiting"
            tone="blue"
            label="Awaiting grade"
            value={awaiting.length}
            sub={
              awaiting.length === 0
                ? 'nothing waiting'
                : awaiting.length === 1
                  ? `${shortTitle(awaiting[0].def.title)} · sent ${md(sentAt(awaiting[0]))}`
                  : `latest sent ${md(sentAt(awaiting[0]))}`
            }
            selected={tab === 'awaiting'}
            onClick={() => selectTab('awaiting')}
          />
          <SummaryCard
            icon="asgsSumGraded"
            tone="lime"
            label="Graded"
            value={graded.length}
            sub={graded.length ? `average score ${Math.round(average * 100)}%` : 'no grades yet'}
            selected={tab === 'graded'}
            onClick={() => selectTab('graded')}
          />
          <SummaryCard
            icon="asgsSumOverdue"
            tone="pink"
            label="Overdue"
            value={overdue.length}
            sub={overdue.length ? `${shortTitle(overdue[0].def.title)} · was due ${md(overdue[0].def.due)}` : 'all on time so far'}
            onClick={() => selectTab('upcoming')}
          />
        </div>

        <div className="asgs-layout">
          <div className="asgs-main">
            <div className="tabs" role="tablist" aria-label="Assignment status">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  className={`tab ${tab === t.key ? 'is-active' : ''}`}
                  onClick={() => selectTab(t.key)}
                >
                  <span className={tab === t.key ? 't-label' : 't-body'}>{t.label}</span>
                  <span className="tab__count t-label-sm">{counts[t.key]}</span>
                </button>
              ))}
            </div>

            {sections.length === 0 ? (
              <div className="panel-empty asgs-empty">
                <p className="t-label c-primary">{filtered ? 'No assignments match' : emptyText[tab]}</p>
                <p className="t-body-sm c-secondary">
                  {filtered ? 'Try another course or search term.' : 'New work shows up here as soon as your instructor posts it.'}
                </p>
                {filtered && (
                  <button
                    className="btn asgs-btn"
                    onClick={() => {
                      setQuery('');
                      setParam('course', null);
                    }}
                  >
                    <span className="t-button">Clear filters</span>
                  </button>
                )}
              </div>
            ) : (
              sections.map((s) => (
                <section key={s.title} className="asgs-section" aria-label={s.title}>
                  <h2 className="t-label c-secondary">{s.title}</h2>
                  {s.items.map((i) => (
                    <AssignmentRow key={i.def.id} item={i} now={now} />
                  ))}
                  {s.note}
                </section>
              ))
            )}
          </div>

          <aside className="asgs-side">
            <section className="asg-card asgs-week" aria-labelledby="asgs-week-title">
              <h2 id="asgs-week-title" className="t-h5 c-primary">
                Next 7 days
              </h2>
              <div className="asgs-week__days">
                {Array.from({ length: 7 }, (_, n) => {
                  const day = startOfDay(now) + n * DAY;
                  const due = open7(day);
                  const label = `${new Date(day).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}${
                    due.length ? `: ${due.map((i) => i.def.title).join(', ')}` : ', nothing due'
                  }`;
                  const content = (
                    <>
                      <span className="t-caption">{wd(day)}</span>
                      <span className="t-label">{new Date(day).getDate()}</span>
                      <span className="asgs-week__dot" style={due[0] ? { background: toneOf(due[0].def.courseId).solid } : undefined} />
                    </>
                  );
                  const cls = `asgs-week__day ${n === 0 ? 'is-today' : ''}`;
                  return due.length ? (
                    <button key={day} className={`${cls} is-due`} aria-label={label} title={due.map((i) => i.def.title).join('\n')} onClick={() => go(due[0])}>
                      {content}
                    </button>
                  ) : (
                    <div key={day} className={cls} aria-label={label} role="img">
                      {content}
                    </div>
                  );
                })}
              </div>
              {dueWeek.length === 0 && overdue.length === 0 ? (
                <p className="t-body-sm c-secondary">Nothing due this week.</p>
              ) : (
                [...overdue, ...dueWeek].map((i) => (
                  <Link key={i.def.id} to={`/assignments/${i.def.id}`} state={{ from: 'assignments' }} className="asgs-week__item t-body-sm">
                    <span className="asgs-week__legend" style={{ background: toneOf(i.def.courseId).solid }} />
                    {i.phase === 'overdue' ? 'Overdue' : wd(i.def.due)} · {shortTitle(i.def.title)}
                  </Link>
                ))
              )}
            </section>

            <GradesByCourse graded={graded} average={average} onPick={(id) => setParams(new URLSearchParams({ tab: 'graded', course: id }), { replace: true })} />
          </aside>
        </div>
      </div>
    </PageFrame>
  );
}

const emptyText: Record<Tab, string> = {
  upcoming: 'Nothing to do right now',
  awaiting: 'Nothing waiting for a grade',
  graded: 'No grades yet',
  all: 'No assignments yet',
};

function relDay(t: number, now: number) {
  const d = daysBetween(now, t);
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d < 7) return wd(t);
  return md(t);
}

type Section = { title: string; items: Item[]; note?: ReactNode };

function buildSections(tab: Tab, list: Item[], sort: Sort, now: number): Section[] {
  const open = list.filter(isOpen);
  const awaiting = list.filter((i) => i.phase === 'submitted');
  const graded = list.filter((i) => i.phase === 'graded');
  const s = (title: string, items: Item[], note?: ReactNode): Section | null =>
    items.length ? { title, items: sortItems(items, sort), note } : null;

  let out: (Section | null)[] = [];
  if (tab === 'upcoming') {
    const recentCut = now - RECENT_DAYS * DAY;
    out = [
      s('Overdue', open.filter((i) => i.phase === 'overdue')),
      s('Due in the next 7 days', open.filter((i) => i.phase !== 'overdue' && i.def.due - now <= 7 * DAY)),
      s('Later', open.filter((i) => i.def.due - now > 7 * DAY)),
      s(
        'Recently submitted',
        [...awaiting, ...graded].filter((i) => Math.max(sentAt(i), gradedAt(i)) >= recentCut),
      ),
    ];
    // Recently submitted reads newest first whatever the sort.
    const recent = out[3];
    if (recent && sort === 'due') recent.items = sortItems(recent.items, 'sent');
  } else if (tab === 'awaiting') {
    out = [s('Waiting for a grade', awaiting, <GraderNote items={awaiting} />)];
  } else if (tab === 'graded') {
    out = [s('Graded this term', graded)];
  } else {
    out = [s('To do', open), s('Waiting for a grade', awaiting), s('Graded', graded)];
  }
  return out.filter((x): x is Section => x !== null);
}

/* ---------------- Pieces ---------------- */

function GraderNote({ items }: { items: Item[] }) {
  const graders = [...new Map(items.map((i) => [i.def.grader.name, i.def])).values()];
  const text =
    graders.length === 1
      ? `${graders[0].grader.name} usually grades within ${graders[0].gradeWithinDays} days.`
      : `Most work is graded within ${Math.max(...graders.map((g) => g.gradeWithinDays))} days.`;
  return (
    <p className="t-body c-primary asgs-note">
      {text} You will get an email and a push notification when it is done.
    </p>
  );
}

function SummaryCard({
  icon,
  tone,
  label,
  value,
  sub,
  selected = false,
  onClick,
}: {
  icon: IconName;
  tone: 'yellow' | 'blue' | 'lime' | 'pink';
  label: string;
  value: number;
  sub: string;
  selected?: boolean;
  onClick: () => void;
}) {
  return (
    <button className={`asgs-stat ${selected ? 'is-selected' : ''}`} aria-pressed={selected} onClick={onClick}>
      <span className={`asgs-stat__chip asgs-stat__chip--${tone}`}>
        <Icon name={icon} size={20} />
      </span>
      <span className="asgs-stat__text">
        <span className="t-caption c-tertiary">{label}</span>
        <span className="t-h4 c-primary">{value}</span>
        <span className="t-caption c-secondary asgs-ellipsis">{sub}</span>
      </span>
    </button>
  );
}

function AssignmentRow({ item, now }: { item: Item; now: number }) {
  const { def, state, phase, courseTitle } = item;
  const tone = toneOf(def.courseId);
  const date = tileDate(item);
  const days = daysBetween(now, def.due);

  let dueMain: ReactNode;
  let dueSub: string;
  if (phase === 'graded') {
    dueMain = <span className="c-success">Graded {md(gradedAt(item))}</span>;
    dueSub = `by ${def.grader.name}`;
  } else if (phase === 'submitted') {
    dueMain = <span className="c-secondary">Sent {md(sentAt(item))}</span>;
    dueSub = `graded within ${def.gradeWithinDays} days`;
  } else {
    const late = -days;
    dueMain =
      phase === 'overdue' ? (
        <span className="c-error">{late <= 0 ? 'Due earlier today' : `Overdue by ${late} ${late === 1 ? 'day' : 'days'}`}</span>
      ) : days <= 1 ? (
        <span className="c-warning">{days === 0 ? 'Due today' : 'Due tomorrow'}</span>
      ) : (
        <span className="c-primary">Due in {days} days</span>
      );
    dueSub = `${days < 7 ? wd(def.due) : md(def.due)}, ${hm(def.due)}${state.savedAt ? ' · draft saved' : ''}`;
  }

  const action =
    phase === 'not-started' ? (
      <span className="asgs-btn asgs-btn--primary t-button">Start</span>
    ) : phase === 'in-progress' || phase === 'overdue' ? (
      <span className="asgs-btn t-button">Continue</span>
    ) : (
      <span className="asgs-btn asgs-btn--link t-button">{phase === 'graded' ? 'View feedback' : 'View submission'}</span>
    );

  return (
    <Link
      to={`/assignments/${def.id}`}
      state={{ from: 'assignments' }}
      className="asgs-row"
      aria-label={`${def.title}, ${courseTitle}`}
    >
      <span className="asgs-row__date" style={{ background: tone.bg, color: tone.fg } as CSSProperties}>
        <span className="t-caption">{wd(date)}</span>
        <span className="t-h4">{new Date(date).getDate()}</span>
      </span>
      <span className="asgs-row__body">
        <span className="t-label c-primary asgs-ellipsis">{def.title}</span>
        <span className="t-caption c-tertiary asgs-ellipsis">
          {courseTitle} · Lesson {def.lesson} · {def.points} points
        </span>
      </span>
      <PhasePill item={item} />
      <span className="asgs-row__due">
        <span className="t-label-sm">{dueMain}</span>
        <span className="t-caption c-tertiary asgs-ellipsis">{dueSub}</span>
      </span>
      {action}
    </Link>
  );
}

function PhasePill({ item }: { item: Item }) {
  const { phase, def, score } = item;
  const map: Record<Phase, { cls: string; icon: IconName; label: string }> = {
    'not-started': { cls: 'new', icon: 'statusNotStarted', label: 'Not started' },
    'in-progress': { cls: 'progress', icon: 'statusEdit', label: 'In progress' },
    overdue: { cls: 'overdue', icon: 'statusNotStarted', label: 'Overdue' },
    submitted: { cls: 'submitted', icon: 'statusSubmitted', label: 'Submitted' },
    graded: { cls: 'graded', icon: 'statusGraded', label: 'Graded' },
  };
  const m = map[phase];
  return (
    <span className={`asg-status asgs-pill asgs-pill--${m.cls} t-label-sm`}>
      <Icon name={m.icon} size={12} />
      {m.label}
      {phase === 'graded' && score !== null && (
        <span className="t-label asgs-pill__score">
          {Math.round(score * def.points)}/{def.points}
        </span>
      )}
    </span>
  );
}

function GradesByCourse({ graded, average, onPick }: { graded: Item[]; average: number; onPick: (courseId: string) => void }) {
  const rows = [...new Set(graded.map((i) => i.def.courseId))]
    .map((id) => {
      const mine = graded.filter((i) => i.def.courseId === id);
      return {
        id,
        title: mine[0].courseTitle,
        pct: mine.reduce((s, i) => s + (i.score ?? 0), 0) / mine.length,
        count: mine.length,
      };
    })
    .sort((a, b) => b.pct - a.pct);

  return (
    <LayeredCard
      radius="lg"
      className="asgs-grades"
      title="Grades by course"
      footer={
        <p className="t-body-sm c-secondary">
          {graded.length
            ? `Average across ${graded.length} graded ${graded.length === 1 ? 'assignment' : 'assignments'}: ${Math.round(average * 100)}%`
            : 'Grades show up here once your work is marked.'}
        </p>
      }
    >
      {rows.map((r) => (
        <button
          key={r.id}
          className="asgs-grade"
          onClick={() => onPick(r.id)}
          aria-label={`${r.title}: ${Math.round(r.pct * 100)}% across ${r.count} graded. Show these assignments`}
        >
          <span className="asgs-grade__head">
            <span className="t-body-sm c-primary asgs-ellipsis">{r.title}</span>
            <span className="t-label-sm c-primary">{Math.round(r.pct * 100)}%</span>
          </span>
          <span className="asgs-grade__track">
            <span
              className="asgs-grade__fill"
              style={{ width: `${r.pct * 100}%`, '--rubric-color': toneOf(r.id).solid } as CSSProperties}
            />
          </span>
        </button>
      ))}
    </LayeredCard>
  );
}
