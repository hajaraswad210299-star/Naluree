import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon, Modal, useToast } from '../../components/ui';
import { assignments } from '../../data/assignments';
import { calendarLabels, liveSessions, todayStudy } from '../../data/calendar';
import { enrolledCourses } from '../../data/courses';
import { demoNow } from '../../data/dashboard';
import { getQuiz, seedResults } from '../../data/quizzes';
import type { IconName } from '../../lib/assets';
import { toneOf } from '../../lib/courseTone';
import { learningGoalOf, useProgressState } from '../../lib/progressStore';
import './calendar.css';

/* ---------------- Events ---------------- */

type Kind = 'due' | 'live' | 'sent' | 'graded' | 'expected' | 'quiz' | 'completed';

type CalEvent = {
  id: string;
  kind: Kind;
  courseId: string;
  at: number;
  /** Chip text in the month grid. */
  label: string;
  title: string;
  status: string;
  lines: { icon: IconName; text: string }[];
  pill: { icon: IconName; text: string };
  cover: string;
  cta: { label: string; to: string } | null;
};

/** Earlier kinds come first inside a day cell. */
const kindOrder: Kind[] = ['live', 'due', 'quiz', 'sent', 'graded', 'expected', 'completed'];

const DAY = 86_400_000;
const startOfDay = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
const daysBetween = (from: number, to: number) => Math.round((startOfDay(to) - startOfDay(from)) / DAY);
const fmt = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString('en-US', o);
const hm = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const wdMd = (t: number) => fmt(t, { weekday: 'short', month: 'short', day: 'numeric' });
const courseTitle = (id: string) => enrolledCourses.find((c) => c.id === id)?.title ?? 'Course';
/** "Data Visualization with Tableau" → "Data Visualization" */
const courseShort = (id: string) => courseTitle(id).split(' with ')[0];

function inDays(t: number, now: number) {
  const d = daysBetween(now, t);
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d === -1) return 'yesterday';
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}

/** The demo date with the real time of day, so time-based states (Join opens) can be tried out. */
function demoClock() {
  const real = new Date();
  const d = new Date(demoNow);
  d.setHours(Math.max(real.getHours(), demoNow.getHours()), real.getMinutes());
  return d.getTime();
}

function useEvents(now: number): CalEvent[] {
  const store = useProgressState();
  return useMemo(() => {
    const out: CalEvent[] = [];

    for (const def of assignments) {
      const cal = calendarLabels[def.id];
      if (!cal || (def.listFrom ?? 0) > now) continue;
      const state = store.assignments[def.id] ?? def.seed;
      const base = {
        courseId: def.courseId,
        cover: def.cover,
        pill: { icon: 'bookOpen' as IconName, text: `Lesson ${def.lesson}` },
      };
      const to = `/assignments/${def.id}`;
      const points = { icon: 'popStar' as IconName, text: `${def.points} points · graded by ${def.grader.name}` };
      const course = { icon: 'popBook' as IconName, text: courseTitle(def.courseId) };
      const started = Boolean(state.file || state.note || state.savedAt);
      const open = state.status === 'draft';
      const dueStatus = !open
        ? state.status === 'graded'
          ? 'Graded'
          : 'Submitted · waiting for a grade'
        : def.due < now
          ? 'Overdue'
          : started
            ? `In progress${state.savedAt ? ' · draft saved' : ''}`
            : 'Not started';

      out.push({
        ...base,
        id: `${def.id}:due`,
        kind: 'due',
        at: def.due,
        label: cal.due ?? `${cal.short} due`,
        title: def.title,
        status: dueStatus,
        lines: [{ icon: 'popTime', text: `Due ${wdMd(def.due)}, ${hm(def.due)} · ${inDays(def.due, now)}` }, course, points],
        cta: { label: open ? (started ? 'Open assignment' : 'Start assignment') : state.status === 'graded' ? 'View feedback' : 'View submission', to },
      });
      if (state.submittedAt) {
        out.push({
          ...base,
          id: `${def.id}:sent`,
          kind: 'sent',
          at: state.submittedAt,
          label: `${cal.short} sent`,
          title: def.title,
          status: 'Submitted',
          lines: [{ icon: 'popTime', text: `Sent ${wdMd(state.submittedAt)}, ${hm(state.submittedAt)}` }, course, points],
          cta: { label: 'View submission', to },
        });
      }
      if (state.status === 'submitted' && state.submittedAt) {
        const expected = state.submittedAt + def.gradeWithinDays * DAY;
        out.push({
          ...base,
          id: `${def.id}:expected`,
          kind: 'expected',
          at: expected,
          label: `${cal.short} grade`,
          title: def.title,
          status: 'Grade expected',
          lines: [
            { icon: 'popTime', text: `${def.grader.name} grades within ${def.gradeWithinDays} days · by ${wdMd(expected)}` },
            course,
            points,
          ],
          cta: { label: 'View submission', to },
        });
      }
      if (state.grade) {
        const total = state.grade.scores.reduce((a, b) => a + b, 0);
        const pct = Math.round((total / def.points) * 100);
        out.push({
          ...base,
          id: `${def.id}:graded`,
          kind: 'graded',
          at: state.grade.gradedAt,
          label: `Graded ${pct}`,
          title: def.title,
          status: `Graded ${total}/${def.points}`,
          lines: [{ icon: 'popTime', text: `Graded ${wdMd(state.grade.gradedAt)}` }, course, { icon: 'popStar', text: `by ${def.grader.name}` }],
          cta: { label: 'View feedback', to },
        });
        const cert = state.grade.certificate;
        if (cert) {
          out.push({
            ...base,
            id: `${def.courseId}:completed`,
            kind: 'completed',
            at: cert.completedAt,
            label: 'Completed',
            title: `${courseTitle(def.courseId)} completed`,
            status: 'Course complete',
            pill: { icon: 'bookOpen', text: `${def.totalLessons} of ${def.totalLessons} lessons` },
            lines: [
              { icon: 'popTime', text: `Completed ${wdMd(cert.completedAt)}` },
              { icon: 'popStar', text: `Certificate ${cert.id}` },
            ],
            cta: { label: 'View certificate', to: '/certificates' },
          });
        }
      }
    }

    // Latest quiz result per lesson.
    const results: Record<string, { score: number; correct: number; total: number; submittedAt: number }> = {};
    for (const [key, r] of Object.entries(seedResults)) results[key] = r;
    for (const [key, list] of Object.entries(store.quizResults)) if (list.length) results[key] = list[list.length - 1];
    for (const [key, r] of Object.entries(results)) {
      const [courseId, lessonStr] = key.split('/');
      const lesson = Number(lessonStr);
      const quiz = getQuiz(courseId, lesson);
      if (!quiz) continue;
      out.push({
        id: `${key}:quiz`,
        kind: 'quiz',
        courseId,
        at: r.submittedAt,
        label: `Quiz ${r.score}%`,
        title: quiz.title,
        status: r.score >= quiz.passMark ? 'Quiz passed' : 'Quiz not passed yet',
        lines: [
          { icon: 'popTime', text: `Taken ${wdMd(r.submittedAt)}, ${hm(r.submittedAt)}` },
          { icon: 'popBook', text: courseTitle(courseId) },
          { icon: 'popStar', text: `${r.correct} of ${r.total} correct · ${r.score}%` },
        ],
        pill: { icon: 'bookOpen', text: `Lesson ${lesson}` },
        cover: enrolledCourses.find((c) => c.id === courseId)?.cover ?? '',
        cta: { label: 'Review answers', to: `/courses/${courseId}/lessons/${lesson}/quiz/result` },
      });
    }

    for (const s of liveSessions) {
      out.push({
        id: s.id,
        kind: 'live',
        courseId: s.courseId,
        at: s.start,
        label: `${hm(s.start)} ${s.title.startsWith('Live Q&A') ? 'Q&A' : s.title.split(':')[0]}`,
        title: s.title,
        status: `Live session · ${inDays(s.start, now)}`,
        lines: [
          { icon: 'popTime', text: `${wdMd(s.start)}, ${hm(s.start)} – ${hm(s.end)}` },
          { icon: 'popBook', text: courseTitle(s.courseId) },
          { icon: 'popStar', text: `Hosted by ${s.host}` },
        ],
        pill: { icon: 'calLive', text: `Live · ${hm(s.start)}` },
        cover: s.cover,
        cta: { label: 'Go to course', to: s.href },
      });
    }

    return out.sort((a, b) => kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind) || a.at - b.at);
  }, [store.assignments, store.quizResults, now]);
}

/* ---------------- Page ---------------- */

const courseOrder = [
  'data-visualization-tableau',
  'sql-for-analysts',
  'leadership-basics',
  'business-writing-essentials',
  'ux-research-fundamentals',
  'spanish-for-travelers',
];
const HIDDEN_KEY = 'naluree.calendar.hidden';
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function readHidden(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function CalendarPage() {
  const now = demoNow.getTime();
  const today = startOfDay(now);
  const events = useEvents(now);
  const [params, setParams] = useSearchParams();
  const [hidden, setHidden] = useState<string[]>(readHidden);
  const [popover, setPopover] = useState<{ event: CalEvent; anchor: HTMLElement } | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);

  // Month in view (?m=2026-10) and the day shown in the side panel (?d=2026-10-28).
  const parseDay = (v: string | null) => {
    const m = v?.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
    return m ? new Date(+m[1], +m[2] - 1, m[3] ? +m[3] : 1).getTime() : null;
  };
  const selected = parseDay(params.get('d')) ?? today;
  const monthStart = (() => {
    const t = parseDay(params.get('m')) ?? selected;
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  })();
  const key = (t: number, withDay = true) => {
    const d = new Date(t);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return withDay ? `${d.getFullYear()}-${mm}-${String(d.getDate()).padStart(2, '0')}` : `${d.getFullYear()}-${mm}`;
  };
  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  };
  const shiftMonth = (n: number) => {
    const d = new Date(monthStart.getFullYear(), monthStart.getMonth() + n, 1);
    setPopover(null);
    update({ m: d.getTime() === new Date(new Date(today).getFullYear(), new Date(today).getMonth(), 1).getTime() ? null : key(d.getTime(), false) });
  };
  const goToday = () => {
    setPopover(null);
    update({ m: null, d: null });
  };
  const selectDay = (t: number) => update({ d: startOfDay(t) === today ? null : key(t) });

  useEffect(() => {
    localStorage.setItem(HIDDEN_KEY, JSON.stringify(hidden));
  }, [hidden]);

  const shown = events.filter((e) => !hidden.includes(e.courseId));
  const byDay = new Map<number, CalEvent[]>();
  for (const e of shown) {
    const k = startOfDay(e.at);
    byDay.set(k, [...(byDay.get(k) ?? []), e]);
  }

  // Grid: Monday-first weeks covering the month.
  const firstCell = (() => {
    const offset = (monthStart.getDay() + 6) % 7;
    return new Date(monthStart.getFullYear(), monthStart.getMonth(), 1 - offset).getTime();
  })();
  const daysInMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((daysInMonth + (monthStart.getDay() + 6) % 7) / 7);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(firstCell);
    d.setDate(d.getDate() + i);
    return d.getTime();
  });

  const week = shown.filter((e) => e.at >= now && e.at - now <= 7 * DAY);
  const deadlines = week.filter((e) => e.kind === 'due' && !/^(Submitted|Graded)/.test(e.status)).length;
  const lives = week.filter((e) => e.kind === 'live').length;

  const toggleCourse = (id: string) =>
    setHidden((h) => (h.includes(id) ? h.filter((x) => x !== id) : [...h, id]));

  const topBar = <TopBar crumbs={[{ label: 'Learning' }, { label: 'Calendar' }]} />;

  return (
    <PageFrame topBar={topBar}>
      <div className="cal-page">
        <header className="cal-head">
          <div className="cal-head__text">
            <h1 className="t-h3 c-primary">Calendar</h1>
            <p className="t-body-sm c-secondary">
              {deadlines} {deadlines === 1 ? 'deadline' : 'deadlines'} and {lives} live {lives === 1 ? 'session' : 'sessions'} in the next 7 days
            </p>
          </div>
          <button className="btn" onClick={() => setSyncOpen(true)}>
            <Icon name="calSync" />
            <span className="t-button">Sync to calendar app</span>
          </button>
        </header>

        <div className="cal-layout">
          <section className="cal-month" aria-label={fmt(monthStart.getTime(), { month: 'long', year: 'numeric' })}>
            <div className="cal-month__head">
              <h2 className="t-h5 c-primary" aria-live="polite">
                {fmt(monthStart.getTime(), { month: 'long', year: 'numeric' })}
              </h2>
              <button className="cal-nav" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
                <Icon name="calPrev" />
              </button>
              <button className="cal-today-btn t-button" onClick={goToday}>
                Today
              </button>
              <button className="cal-nav" aria-label="Next month" onClick={() => shiftMonth(1)}>
                <Icon name="calNext" />
              </button>
            </div>
            <div className="cal-weekdays" aria-hidden>
              {weekdays.map((w) => (
                <span key={w} className="t-caption c-tertiary">
                  {w}
                </span>
              ))}
            </div>
            <div className="cal-grid" role="grid">
              {cells.map((t) => {
                const other = new Date(t).getMonth() !== monthStart.getMonth();
                const isToday = t === today;
                const list = byDay.get(t) ?? [];
                const visible = list.slice(0, 3);
                const more = list.length - visible.length;
                return (
                  <div
                    key={t}
                    role="gridcell"
                    aria-selected={t === selected}
                    className={[
                      'cal-day',
                      other && 'is-other',
                      isToday && 'is-today',
                      t < today && 'is-past',
                      t === selected && !isToday && 'is-selected',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => selectDay(t)}
                  >
                    <button
                      className="cal-day__num t-label-sm"
                      aria-label={`${fmt(t, { weekday: 'long', month: 'long', day: 'numeric' })}${list.length ? `, ${list.length} ${list.length === 1 ? 'event' : 'events'}` : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        selectDay(t);
                      }}
                    >
                      {new Date(t).getDate()}
                    </button>
                    {visible.map((e) => (
                      <EventChip
                        key={e.id}
                        event={e}
                        past={t < today}
                        active={popover?.event.id === e.id}
                        onOpen={(el) => {
                          setPopover((p) => (p?.event.id === e.id ? null : { event: e, anchor: el }));
                        }}
                      />
                    ))}
                    {more > 0 && (
                      <span className="cal-day__more t-caption c-tertiary">+{more} more</span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="cal-side">
            <DayPanel day={selected} today={today} events={byDay.get(selected) ?? []} onOpen={(e, el) => setPopover({ event: e, anchor: el })} onToday={goToday} />
            <section className="cal-card cal-courses" aria-labelledby="cal-courses-title">
              <header>
                <h2 id="cal-courses-title" className="t-h5 c-primary">
                  Show on calendar
                </h2>
                <p className="t-body-sm c-secondary">Switch a course off to hide its events</p>
              </header>
              {courseOrder.map((id) => {
                const on = !hidden.includes(id);
                return (
                  <label key={id} className="cal-course">
                    <span className="cal-course__dot" style={{ background: toneOf(id).solid }} />
                    <span className="t-body c-primary">{courseTitle(id)}</span>
                    <input type="checkbox" role="switch" className="cal-switch" checked={on} onChange={() => toggleCourse(id)} />
                  </label>
                );
              })}
            </section>
          </aside>
        </div>
      </div>

      {popover && <EventPopover event={popover.event} anchor={popover.anchor} onClose={() => setPopover(null)} />}
      <SyncModal open={syncOpen} onClose={() => setSyncOpen(false)} events={events.filter((e) => e.at >= today)} />
    </PageFrame>
  );
}

/* ---------------- Pieces ---------------- */

function EventChip({
  event,
  past,
  active,
  onOpen,
}: {
  event: CalEvent;
  past: boolean;
  active: boolean;
  onOpen: (el: HTMLElement) => void;
}) {
  const tone = toneOf(event.courseId);
  return (
    <button
      className={`cal-chip ${past ? 'is-past' : ''} ${active ? 'is-active' : ''}`}
      style={{ '--chip-bg': tone.bg, '--chip-fg': tone.fg, '--chip-solid': tone.solid } as CSSProperties}
      aria-haspopup="dialog"
      aria-expanded={active}
      aria-label={`${event.title}: ${event.label}`}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(e.currentTarget);
      }}
    >
      <span className="cal-chip__bar" />
      <span className="t-label-sm cal-chip__text">{event.label}</span>
    </button>
  );
}

function DayPanel({
  day,
  today,
  events,
  onOpen,
  onToday,
}: {
  day: number;
  today: number;
  events: CalEvent[];
  onOpen: (e: CalEvent, el: HTMLElement) => void;
  onToday: () => void;
}) {
  const navigate = useNavigate();
  const { dailyMinutes } = learningGoalOf(useProgressState());
  const isToday = day === today;
  const rel = daysBetween(today, day);
  const title = isToday ? 'Today' : rel === 1 ? 'Tomorrow' : rel === -1 ? 'Yesterday' : fmt(day, { weekday: 'long' });
  const live = events.find((e) => e.kind === 'live');
  const session = live ? liveSessions.find((s) => s.id === live.id) : undefined;
  const others = events.filter((e) => e !== live);

  // Re-render every 30s so "Join opens at" flips to "Join" on time.
  const [clock, setClock] = useState(demoClock);
  useEffect(() => {
    const t = setInterval(() => setClock(demoClock()), 30_000);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="cal-day-panel" aria-labelledby="cal-day-title">
      <div className="cal-day-panel__inner">
        <header className="cal-day-panel__head">
          <h2 id="cal-day-title" className="t-h5 c-primary">
            {title}
          </h2>
          <span className="t-caption c-tertiary">{wdMd(day)}</span>
        </header>

        {live && session && (
          <>
            <div className="cal-media">
              <img src={session.cover} alt="" />
              <span className="cal-media__pill t-label-sm">
                <Icon name="calLive" size={14} />
                {isToday ? `Live today · ${hm(session.start)}` : `Live · ${hm(session.start)}`}
              </span>
            </div>
            <button className="cal-entry" onClick={(e) => onOpen(live, e.currentTarget)}>
              <span className="cal-entry__bar" style={{ background: toneOf(live.courseId).solid }} />
              <span className="cal-entry__text">
                <span className="t-label c-primary">{session.title}</span>
                <span className="t-caption c-secondary">
                  {hm(session.start)} – {hm(session.end)} · {session.host} · {courseShort(session.courseId)}
                </span>
              </span>
            </button>
            <JoinButton start={session.start} end={session.end} opensMin={session.joinOpensMin} clock={clock} isToday={isToday} />
          </>
        )}

        {others.map((e) => (
          <button key={e.id} className="cal-entry" onClick={(ev) => onOpen(e, ev.currentTarget)}>
            <span className="cal-entry__bar" style={{ background: toneOf(e.courseId).solid }} />
            <span className="cal-entry__text">
              <span className="t-label c-primary">{e.title}</span>
              <span className="t-caption c-secondary">
                {e.status} · {courseShort(e.courseId)}
              </span>
            </span>
          </button>
        ))}

        {events.length === 0 && (
          <div className="cal-day-panel__empty">
            <p className="t-label c-primary">Nothing planned</p>
            <p className="t-body-sm c-secondary">
              {day < today ? 'No deadlines or sessions on this day.' : 'A good day to catch up on a lesson.'}
            </p>
            {day >= today && (
              <button className="cal-small-btn" onClick={() => navigate('/courses')}>
                <span className="t-button">Go to my courses</span>
              </button>
            )}
          </div>
        )}

        {isToday && (
          <div className="cal-goal">
            <div className="cal-goal__head">
              <span className="t-body-sm c-secondary">Daily study goal</span>
              <span className="t-label-sm c-primary">
                {todayStudy.minutes} of {dailyMinutes} min
              </span>
            </div>
            <div
              className="cal-goal__track"
              role="progressbar"
              aria-label="Daily study goal"
              aria-valuemin={0}
              aria-valuemax={dailyMinutes}
              aria-valuenow={Math.min(todayStudy.minutes, dailyMinutes)}
            >
              <span style={{ width: `${Math.min(1, todayStudy.minutes / dailyMinutes) * 100}%` }} />
            </div>
          </div>
        )}
      </div>
      <footer className="cal-day-panel__foot">
        <Icon name="calFileList" size={14} />
        {isToday ? (
          <span className="t-body-sm c-secondary">Select a day in the grid to see its plan</span>
        ) : (
          <button className="t-body-sm c-link" onClick={onToday}>
            Back to today
          </button>
        )}
      </footer>
    </section>
  );
}

function JoinButton({ start, end, opensMin, clock, isToday }: { start: number; end: number; opensMin: number; clock: number; isToday: boolean }) {
  const toast = useToast();
  const opens = start - opensMin * 60_000;
  if (clock > end) {
    return (
      <button className="cal-join" disabled>
        <Icon name="calJoin" />
        <span className="t-button">Session ended</span>
      </button>
    );
  }
  if (clock < opens) {
    return (
      <button className="cal-join" disabled>
        <Icon name="calJoin" />
        <span className="t-button">{isToday ? `Join opens at ${hm(opens)}` : `Join opens ${wdMd(opens)}, ${hm(opens)}`}</span>
      </button>
    );
  }
  return (
    <button className="cal-join is-open" onClick={() => toast('Joining the live session…')}>
      <Icon name="calJoin" />
      <span className="t-button">Join live session</span>
    </button>
  );
}

function EventPopover({ event, anchor, onClose }: { event: CalEvent; anchor: HTMLElement; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [pos, setPos] = useState<{ top: number; left: number; caret: number; side: 'left' | 'right' } | null>(null);
  const tone = toneOf(event.courseId);

  useLayoutEffect(() => {
    const place = () => {
      const a = anchor.getBoundingClientRect();
      const el = ref.current;
      if (!el || !a.width) return onClose();
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const gap = 12;
      const side = a.right + gap + w <= window.innerWidth - 8 ? 'right' : 'left';
      const left = side === 'right' ? a.right + gap : a.left - gap - w;
      const center = a.top + a.height / 2;
      // Sit the caret near the bottom (as in the design), but keep the card on screen.
      const top = Math.max(8, Math.min(center - h + 40, window.innerHeight - h - 8));
      setPos({ top, left, caret: Math.max(16, Math.min(center - top - 8, h - 24)), side });
    };
    place();
    window.addEventListener('resize', place);
    document.querySelector('.main-panel__scroll')?.addEventListener('scroll', place);
    return () => {
      window.removeEventListener('resize', place);
      document.querySelector('.main-panel__scroll')?.removeEventListener('scroll', place);
    };
  }, [anchor, event, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (onClose(), anchor.focus());
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !anchor.contains(t)) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    ref.current?.querySelector<HTMLElement>('.cal-pop__cta, .cal-pop__close')?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [anchor, onClose]);

  return createPortal(
    <div
      ref={ref}
      className={`cal-pop cal-pop--${pos?.side ?? 'right'}`}
      role="dialog"
      aria-label={event.title}
      style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, visibility: pos ? 'visible' : 'hidden', '--caret-top': `${pos?.caret ?? 0}px` } as CSSProperties}
    >
      <div className="cal-pop__media">
        {event.cover && <img src={event.cover} alt="" />}
        <span className="cal-pop__glass t-label-sm">
          <Icon name={event.pill.icon} size={14} />
          {event.pill.text}
        </span>
        <button className="cal-pop__glass cal-pop__close" aria-label="Close" onClick={onClose}>
          <Icon name="popClose" size={14} />
        </button>
      </div>
      <div className="cal-pop__body">
        <span className="cal-pop__status t-caption">
          <span className="cal-pop__dot" style={{ background: tone.solid }} />
          {event.status}
        </span>
        <h3 className="t-h5">{event.title}</h3>
      </div>
      <ul className="cal-pop__meta">
        {event.lines.map((l) => (
          <li key={l.text} className="t-body-sm">
            <Icon name={l.icon} size={14} />
            {l.text}
          </li>
        ))}
      </ul>
      {event.cta && (
        <button
          className="cal-pop__cta"
          onClick={() => {
            onClose();
            navigate(event.cta!.to, { state: { from: 'calendar' } });
          }}
        >
          <span className="t-button">{event.cta.label}</span>
          <Icon name="arrowRightWhite" />
        </button>
      )}
    </div>,
    document.body,
  );
}

/* ---------- Sync ---------- */

const icsDate = (t: number) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function SyncModal({ open, onClose, events }: { open: boolean; onClose: () => void; events: CalEvent[] }) {
  const toast = useToast();
  const feed = 'https://calendar.naluree.com/feed/rafael-franco-7f3k2.ics';
  const download = () => {
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Naluree//Calendar//EN'];
    for (const e of events.filter((x) => x.kind === 'due' || x.kind === 'live')) {
      const live = liveSessions.find((s) => s.id === e.id);
      lines.push(
        'BEGIN:VEVENT',
        `UID:${e.id}@naluree.com`,
        `DTSTAMP:${icsDate(Date.now())}`,
        `DTSTART:${icsDate(live ? live.start : e.at - 30 * 60_000)}`,
        `DTEND:${icsDate(live ? live.end : e.at)}`,
        `SUMMARY:${(e.kind === 'due' ? `Due: ${e.title}` : e.title).replace(/[,;]/g, '\\$&')}`,
        `DESCRIPTION:${courseTitle(e.courseId).replace(/[,;]/g, '\\$&')}`,
        'END:VEVENT',
      );
    }
    lines.push('END:VCALENDAR');
    const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'naluree-calendar.ics' });
    a.click();
    URL.revokeObjectURL(url);
    toast('Calendar file downloaded');
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(feed);
      toast('Feed link copied');
    } catch {
      toast('Could not copy. Select the link and copy it.');
    }
  };
  const upcoming = events.filter((e) => e.kind === 'due' || e.kind === 'live').length;
  return (
    <Modal open={open} onClose={onClose} title="Sync to calendar app" width={480}>
      <div className="cal-sync">
        <p className="t-body-sm c-secondary">
          Subscribe once and new deadlines and live sessions show up in Google Calendar, Outlook or Apple Calendar by themselves.
        </p>
        <label className="cal-sync__field">
          <span className="t-label c-primary">Your private feed link</span>
          <div className="cal-sync__row">
            <input className="cal-sync__input t-body" readOnly value={feed} onFocus={(e) => e.currentTarget.select()} />
            <button className="btn" onClick={copy}>
              <span className="t-button">Copy</span>
            </button>
          </div>
        </label>
        <p className="t-caption c-tertiary">Keep this link to yourself. Anyone with it can see your schedule.</p>
      </div>
      <div className="cal-sync__foot">
        <span className="t-body-sm c-secondary">
          Or download {upcoming} upcoming {upcoming === 1 ? 'event' : 'events'} once.
          </span>
        <button className="btn" onClick={download}>
          <span className="t-button">Download .ics</span>
        </button>
      </div>
    </Modal>
  );
}

