import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon, LayeredCard, Modal, useToast } from '../../components/ui';
import {
  formatFileSize,
  getAssignment,
  type AssignmentDef,
  type AssignmentState,
  type SubmittedFile,
} from '../../data/assignments';
import { enrolledCourses } from '../../data/courses';
import { getCourseDetail } from '../../data/courseDetail';
import { demoNow } from '../../data/dashboard';
import { enrolledCoursesOf, progressActions, useProgressState, withProgress } from '../../lib/progressStore';
import { ResourceItem } from '../course-home/SideCards';
import '../course-home/course-home.css';
import '../quiz/quiz.css';
import './assignment.css';

const DAY = 24 * 60 * 60 * 1000;
const fmt = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleString('en-US', { hourCycle: 'h23', ...o });
const dayTime = (t: number) => `${fmt(t, { month: 'short', day: 'numeric' })}, ${fmt(t, { hour: '2-digit', minute: '2-digit' })}`;
const wdDayTime = (t: number) => `${fmt(t, { weekday: 'short' })}, ${dayTime(t)}`;
const wdDate = (t: number) => fmt(t, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const wdDay = (t: number) => fmt(t, { weekday: 'short', month: 'short', day: 'numeric' });
const hm = (t: number) => fmt(t, { hour: '2-digit', minute: '2-digit' });
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

/** The demo runs on Oct 23, 2026; actions made now take that date with the real time of day. */
function demoClock() {
  const real = new Date();
  const d = new Date(demoNow);
  d.setHours(Math.max(real.getHours(), demoNow.getHours()), real.getMinutes());
  return d.getTime();
}

export function AssignmentPage() {
  const { assignmentId = '' } = useParams();
  const def = getAssignment(assignmentId);
  const store = useProgressState();
  const location = useLocation();
  if (!def) return <AssignmentNotFound />;

  const state = store.assignments[def.id] ?? def.seed;
  const course = enrolledCourses.find((c) => c.id === def.courseId);
  const courseTitle = course?.title ?? 'Course';
  const detail = def.lesson === def.totalLessons ? getCourseDetail(def.courseId, enrolledCoursesOf(store)) : null;
  const canFinish = detail ? withProgress(detail, store).course.progress === 100 : false;
  const from = (location.state as { from?: string } | null)?.from ?? (state.status === 'draft' ? 'course' : 'assignments');
  const crumbs =
    from === 'course'
      ? [
          { label: 'Courses', to: '/courses' },
          { label: courseTitle, to: `/courses/${def.courseId}` },
          { label: `Assignment: ${def.title}` },
        ]
      : from === 'calendar'
        ? [{ label: 'Learning', to: '/dashboard' }, { label: 'Calendar', to: '/calendar' }, { label: def.title }]
        : [{ label: 'Learning', to: '/dashboard' }, { label: 'Assignments', to: '/assignments' }, { label: def.title }];

  return (
    <PageFrame topBar={<TopBar crumbs={crumbs} />}>
      {state.status === 'draft' ? (
        <DraftView key={def.id} def={def} state={state} />
      ) : (
        <DoneView def={def} state={state} courseTitle={courseTitle} canFinish={canFinish} />
      )}
    </PageFrame>
  );
}

function AssignmentNotFound() {
  return (
    <PageFrame topBar={<TopBar crumbs={[{ label: 'Assignments', to: '/assignments' }, { label: 'Not found' }]} />}>
      <div className="asg-page">
        <div className="panel-empty panel-empty--page">
          <p className="t-h5 c-primary">This assignment is not available</p>
          <p className="t-body-sm c-tertiary">It may have been removed, or the link is out of date.</p>
          <Link to="/courses" className="btn t-button">
            Back to courses
          </Link>
        </div>
      </div>
    </PageFrame>
  );
}

/* ---------------- Draft (in progress) ---------------- */

type Upload = { file: SubmittedFile; progress: number } | null;

function DraftView({ def, state }: { def: AssignmentDef; state: AssignmentState }) {
  const toast = useToast();
  const [file, setFile] = useState<SubmittedFile | null>(state.file);
  const [note, setNote] = useState(state.note);
  const [upload, setUpload] = useState<Upload>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const now = demoNow.getTime();
  const msLeft = def.due - now;
  const overdue = msLeft < 0;
  const daysLeft = Math.floor(Math.abs(msLeft) / DAY);
  const dirty = file?.name !== state.file?.name || note !== state.note;
  const started = Boolean(state.file || state.note || state.savedAt);

  // Simulated upload: progress fills in about a second, then the file is attached.
  useEffect(() => {
    if (!upload) return;
    if (upload.progress >= 100) {
      setFile(upload.file);
      setUpload(null);
      return;
    }
    const id = window.setTimeout(() => setUpload((u) => u && { ...u, progress: Math.min(100, u.progress + 20) }), 180);
    return () => window.clearTimeout(id);
  }, [upload]);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') {
      setError(`${f.name} is not a PDF. Export your work as PDF and try again.`);
      return;
    }
    const sizeKb = Math.max(1, Math.round(f.size / 1024));
    if (sizeKb > def.maxMb * 1024) {
      setError(`${f.name} is ${formatFileSize(sizeKb)}. The limit is ${def.maxMb} MB.`);
      return;
    }
    setError(null);
    setUpload({ file: { name: f.name, sizeKb, pages: Math.min(def.maxPages, Math.max(1, Math.round(sizeKb / 700))) }, progress: 0 });
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files[0]);
  };

  const save = (silent = false) => {
    const savedAt = demoClock();
    progressActions.saveAssignment(def.id, { ...state, file, note, savedAt });
    if (!silent) toast('Draft saved');
  };

  const submit = () => {
    const t = demoClock();
    progressActions.saveAssignment(def.id, { status: 'submitted', file, note, savedAt: t, submittedAt: t });
    if (def.lesson !== def.totalLessons) progressActions.completeLesson(def.courseId, def.lesson);
    setConfirmOpen(false);
    toast(`Submitted to ${def.grader.name}`);
    window.scrollTo({ top: 0 });
  };

  const savedLine = state.savedAt
    ? `Draft saved ${sameDay(state.savedAt, now) ? 'today' : wdDay(state.savedAt)} at ${hm(state.savedAt)}`
    : 'Not saved yet';

  return (
    <div className="asg-page">
      <header className="asg-header">
        <div className="asg-header__badges">
          <StatusPill status={started ? 'progress' : 'new'} />
          <span className={`due-pill t-caption ${overdue ? 'is-overdue' : ''}`}>
            <Icon name="dueTimeYellow" size={12} />
            Due {dayTime(def.due)} · {overdue ? `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} late` : daysLeft === 0 ? 'today' : `in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`}
          </span>
        </div>
        <h1 className="t-h3 c-primary">Assignment: {def.title}</h1>
        <p className="t-body-sm c-secondary">
          Lesson {def.lesson} · {def.points} points · graded by {def.grader.name} within {def.gradeWithinDays} days
        </p>
      </header>

      <div className="asg-layout">
        <div className="asg-main">
          <BriefCard def={def} />
          <RubricCard def={def} />

          <section className="asg-card" aria-labelledby="submission-title">
            <CardHead
              id="submission-title"
              title="Your submission"
              sub={`${dirty ? 'Unsaved changes' : savedLine} · one PDF only, remove it to upload a different file`}
            />
            {upload ? (
              <FileRow file={upload.file} uploading={upload.progress} onRemove={() => setUpload(null)} />
            ) : file ? (
              <FileRow file={file} onRemove={() => setFile(null)} />
            ) : (
              <div
                className={`dropzone ${dragging ? 'is-dragging' : ''} ${error ? 'has-error' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
              >
                <Icon name="fileTextBlue" size={20} />
                <p className="t-label c-primary">
                  Drag your PDF here or{' '}
                  <button className="dropzone__browse" onClick={() => inputRef.current?.click()}>
                    choose a file
                  </button>
                </p>
                <p className={`t-caption ${error ? 'dropzone__error' : 'c-tertiary'}`} role={error ? 'alert' : undefined}>
                  {error ?? `PDF, up to ${def.maxPages} ${def.maxPages === 1 ? 'page' : 'pages'} and ${def.maxMb} MB`}
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  hidden
                  onChange={(e) => {
                    pick(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </div>
            )}
            <label className="field">
              <span className="t-label c-primary">
                Note to your instructor <span className="c-tertiary">(optional)</span>
              </span>
              <textarea
                className="field__input t-body"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={`Anything ${def.grader.short} should know before grading`}
                rows={3}
              />
            </label>
            <div className="asg-actions">
              <button className="btn t-button" onClick={() => save()} disabled={!dirty || Boolean(upload)}>
                Save draft
              </button>
              <button
                className="btn btn--primary t-button"
                onClick={() => setConfirmOpen(true)}
                disabled={!file || Boolean(upload)}
                title={!file ? 'Attach your PDF first' : undefined}
              >
                <Icon name="sendWhite" />
                Submit assignment
              </button>
            </div>
          </section>
        </div>

        <aside className="asg-side">
          <LayeredCard
            radius="lg"
            title="Status"
            footer={
              <>
                <Icon name="info14" size={14} />
                <p className="t-body-sm c-secondary">Lesson {def.lesson} counts as done when you submit</p>
              </>
            }
          >
            <Detail label="Submission" value={state.savedAt ? 'Draft · not submitted' : 'Not started'} />
            <Detail
              label="Due"
              value={`${dayTime(def.due)} (${overdue ? `${daysLeft} days late` : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`})`}
              tone={overdue ? 'error' : 'warning'}
            />
            <Detail label="Late policy" value={def.latePolicy} />
            <Detail label="Attempts" value="1 submission, edits allowed until due" />
          </LayeredCard>
          <FilesList def={def} title="Files for this assignment" />
        </aside>
      </div>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Submit your assignment?" width={460}>
        <div className="asg-confirm">
          {file && <FileRow file={file} />}
          <p className="t-body c-secondary">
            {def.grader.name} grades within {def.gradeWithinDays} days.{' '}
            {overdue ? `This is ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} late (${def.latePolicy}).` : `You can still edit it until ${dayTime(def.due)}.`}
          </p>
          {!note.trim() && <p className="t-body-sm c-tertiary">You have not added a note to your instructor.</p>}
          <div className="asg-actions">
            <button className="btn t-button" onClick={() => setConfirmOpen(false)}>
              Keep editing
            </button>
            <button className="btn btn--primary t-button" onClick={submit}>
              <Icon name="sendWhite" />
              Submit
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ---------------- Submitted and graded ---------------- */

function DoneView({ def, state, courseTitle, canFinish }: { def: AssignmentDef; state: AssignmentState; courseTitle: string; canFinish: boolean }) {
  const navigate = useNavigate();
  const toast = useToast();
  const now = demoNow.getTime();
  const submittedAt = state.submittedAt ?? now;
  const grade = state.status === 'graded' ? state.grade : undefined;
  const editable = !grade && now < def.due;
  const early = def.due - submittedAt;
  const lateDays = Math.ceil(-early / DAY);
  const total = grade?.scores.reduce((a, b) => a + b, 0) ?? 0;
  const nextLesson = def.lesson < def.totalLessons ? def.lesson + 1 : null;
  const message = () => navigate({ pathname: '/messages', search: new URLSearchParams({ to: def.grader.short, assignment: def.id }).toString() });
  const reopen = () => {
    progressActions.saveAssignment(def.id, { ...state, status: 'draft', submittedAt: null });
    toast('Submission reopened as a draft');
  };
  const earlyText =
    early >= 0
      ? `Sent on time, ${Math.max(1, Math.floor(early / DAY)) === 1 ? '1 day' : `${Math.floor(early / DAY)} days`} before the ${fmt(def.due, { month: 'short', day: 'numeric' })} deadline`
      : `Sent ${lateDays} ${lateDays === 1 ? 'day' : 'days'} late`;
  const expectBy = submittedAt + def.gradeWithinDays * DAY;

  return (
    <div className="asg-page">
      <section className="result-hero" aria-labelledby="asg-title">
        <div className="result-hero__card">
          <div className="result-hero__left">
            <p className="result-hero__status t-body-sm">
              <Icon name={grade ? 'resultDot' : 'dotBlue'} size={8} />
              {grade ? `Graded · ${wdDate(grade.gradedAt)}` : `Submitted · ${wdDayTime(submittedAt)}`}
            </p>
            <div className="result-hero__stack">
              <h1 id="asg-title" className="t-h3">
                {grade ? `You scored ${total}/${def.points} on ${def.title}` : def.title}
              </h1>
              <p className="t-body-sm result-hero__muted">
                {courseTitle} · Lesson {def.lesson} · {def.points} points
                {grade
                  ? ` · graded by ${def.grader.name} ${Math.round((grade.gradedAt - submittedAt) / DAY)} days after you submitted.`
                  : `. ${def.grader.name} grades within ${def.gradeWithinDays} days, so expect your score by ${wdDay(expectBy)}.`}
              </p>
            </div>
            <div className="result-hero__actions">
              {grade?.certificate ? (
                <button className="result-btn result-btn--strong t-label" onClick={() => navigate(`/certificates/${grade.certificate!.id}`)}>
                  <Icon name="awardOnDark16" />
                  View certificate
                </button>
              ) : nextLesson ? (
                <button className="result-btn result-btn--strong t-label" onClick={() => navigate(`/courses/${def.courseId}/lessons/${nextLesson}`)}>
                  <Icon name="arrowRightOnDark" />
                  Continue to lesson {nextLesson}
                </button>
              ) : (
                <button className="result-btn result-btn--strong t-label" onClick={() => navigate(`/courses/${def.courseId}${canFinish ? '/complete' : ''}`)}>
                  <Icon name="arrowRightOnDark" />
                  {canFinish ? 'Finish course' : 'Back to the course'}
                </button>
              )}
              <button className="result-btn t-label" onClick={message}>
                <Icon name="messageOnDark" />
                Message {def.grader.short}
              </button>
            </div>
          </div>
          <button className="result-hero__media" onClick={() => navigate(`/courses/${def.courseId}`)} aria-label={`Open ${courseTitle}`}>
            <img src={def.cover} alt="" />
            <span className="result-hero__pill t-label-sm">
              <Icon name={grade?.certificate ? 'checkFillPill' : 'fileTextPill'} size={14} />
              {grade?.certificate ? 'Course completed' : `Lesson ${def.lesson} of ${def.totalLessons}`}
            </span>
          </button>
        </div>
        <p className="result-hero__footer t-label-sm">
          {grade?.certificate ? (
            <>
              <Icon name="medalLimeText" size={14} />
              Counted toward certificate {grade.certificate.id} · course completed {fmt(grade.certificate.completedAt, { month: 'short', day: 'numeric' })}
            </>
          ) : (
            <>
              <Icon name="timeLimeText" size={14} />
              {earlyText} · lesson {def.lesson} counted as done
            </>
          )}
        </p>
      </section>

      <div className="asg-layout">
        <div className="asg-main">
          {grade ? (
            <>
              <FeedbackCard def={def} state={state} />
              <RubricCard def={def} scores={grade.scores} />
              <SubmissionReadOnly def={def} state={state} />
            </>
          ) : (
            <>
              <SubmissionReadOnly def={def} state={state} onEdit={editable ? reopen : undefined} />
              <BriefCard def={def} />
              <RubricCard def={def} />
            </>
          )}
        </div>
        <aside className="asg-side">
          <LayeredCard
            radius="lg"
            title="Details"
            footer={
              <>
                <Icon name="info14" size={14} />
                <p className="t-body-sm c-secondary">
                  {grade ? 'Grades are final once the course is completed' : 'You get a notification when the grade is posted'}
                </p>
              </>
            }
          >
            {grade && <Detail label="Submitted" value={`${wdDayTime(submittedAt)} · ${early >= 0 ? 'on time' : `${lateDays} days late`}`} />}
            <Detail label="Due" value={`${wdDayTime(def.due)}${grade ? '' : now > def.due ? ' · closed' : ' · open'}`} />
            <Detail label="Attempts" value="1 of 1 used" />
            {!grade && (
              <Detail
                label="Editing"
                value={editable ? `Open until ${dayTime(def.due)}` : `Locked. Ask ${def.grader.short} if you need it reopened`}
              />
            )}
          </LayeredCard>
          <FilesList def={def} title={grade ? 'Files' : 'Files for this assignment'} />
        </aside>
      </div>
    </div>
  );
}

/* ---------------- Pieces ---------------- */

function StatusPill({ status }: { status: 'new' | 'progress' }) {
  return (
    <span className={`asg-status asg-status--${status} t-label-sm`}>
      <Icon name="statusEdit" size={12} />
      {status === 'new' ? 'Not started' : 'In progress'}
    </span>
  );
}

function CardHead({ id, title, sub }: { id?: string; title: string; sub: string }) {
  return (
    <header className="asg-card__head">
      <h2 id={id} className="t-h5 c-primary">
        {title}
      </h2>
      <p className="t-body-sm c-secondary">{sub}</p>
    </header>
  );
}

function BriefCard({ def }: { def: AssignmentDef }) {
  return (
    <section className="asg-card">
      <CardHead title="Brief" sub="What to hand in" />
      <p className="t-body c-secondary">{def.brief}</p>
      <ul className="asg-points">
        {def.requirements.map((r) => (
          <li key={r} className="t-body-sm c-primary">
            <Icon name="checkCircleLink" />
            {r}
          </li>
        ))}
      </ul>
    </section>
  );
}

const rubricColors = ['var(--color-chart-1)', 'var(--color-chart-2)', 'var(--color-chart-3)', 'var(--color-chart-4)'];

function RubricCard({ def, scores }: { def: AssignmentDef; scores?: number[] }) {
  const total = scores?.reduce((a, b) => a + b, 0);
  return (
    <section className="asg-card">
      <CardHead
        title="Rubric"
        sub={scores ? `Your score on each criterion · ${total} of ${def.points}` : `How the ${def.points} points are given`}
      />
      <div className="rubric">
        {def.rubric.map((r, i) => (
          <div key={r.criterion} className="rubric__row" style={{ ['--rubric-color' as string]: rubricColors[i % 4] }}>
            <span className="rubric__color" />
            <div className="rubric__stack">
              <p className="t-label c-primary">{r.criterion}</p>
              <p className="t-caption c-tertiary">{r.desc}</p>
            </div>
            {scores && (
              <div
                className="rubric__track"
                role="meter"
                aria-valuemin={0}
                aria-valuemax={r.points}
                aria-valuenow={scores[i]}
                aria-label={`${r.criterion}: ${scores[i]} of ${r.points}`}
              >
                <div className="rubric__fill" style={{ width: `${(scores[i] / r.points) * 100}%` }} />
              </div>
            )}
            <p className="t-label c-primary rubric__points">{scores ? `${scores[i]}/${r.points}` : `${r.points} pts`}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function FileRow({ file, uploading, onRemove }: { file: SubmittedFile; uploading?: number; onRemove?: () => void }) {
  const toast = useToast();
  const isUploading = uploading !== undefined;
  return (
    <div className="file-row">
      <span className="file-row__icon">
        <Icon name="fileTextBlue" size={20} />
      </span>
      <span className="file-row__info">
        <button className="file-row__name t-label c-primary" onClick={() => toast(`Opening ${file.name}`)} disabled={isUploading}>
          {file.name}
        </button>
        {isUploading ? (
          <span className="file-row__progress" aria-label={`Uploading ${uploading}%`}>
            <span style={{ width: `${uploading}%` }} />
          </span>
        ) : (
          <span className="t-caption c-tertiary">
            {formatFileSize(file.sizeKb)} · {file.pages} {file.pages === 1 ? 'page' : 'pages'}
          </span>
        )}
      </span>
      <span className={`file-row__badge t-label-sm ${isUploading ? 'is-uploading' : ''}`}>{isUploading ? `Uploading ${uploading}%` : 'Uploaded'}</span>
      {onRemove && (
        <button className="icon-btn" onClick={onRemove} aria-label={isUploading ? 'Cancel upload' : `Remove ${file.name}`} title="Remove">
          <Icon name="closeSecondary" />
        </button>
      )}
    </div>
  );
}

function SubmissionReadOnly({ def, state, onEdit }: { def: AssignmentDef; state: AssignmentState; onEdit?: () => void }) {
  const t = state.submittedAt ?? demoNow.getTime();
  const sub = onEdit
    ? `Sent ${wdDay(t)} at ${hm(t)} · you can edit it until ${dayTime(def.due)}`
    : state.status === 'graded'
      ? `Sent ${wdDay(t)} at ${hm(t)} · graded, no more edits`
      : `Sent ${wdDay(t)} at ${hm(t)} · locked after the ${fmt(def.due, { month: 'short', day: 'numeric' })} deadline`;
  return (
    <section className="asg-card">
      <div className="asg-card__row">
        <CardHead title="Your submission" sub={sub} />
        {onEdit && (
          <button className="btn t-button" onClick={onEdit}>
            Edit submission
          </button>
        )}
      </div>
      {state.file && <FileRow file={state.file} />}
      <div className="field">
        <span className="t-label c-primary">Note to your instructor</span>
        <p className={`field__readonly t-body ${state.note ? 'c-primary' : 'c-tertiary'}`}>{state.note || 'No note added.'}</p>
      </div>
    </section>
  );
}

function FeedbackCard({ def, state }: { def: AssignmentDef; state: AssignmentState }) {
  const g = state.grade!;
  return (
    <section className="asg-card">
      <div className="feedback__author">
        <span className="avatar-initials feedback__avatar t-label">{def.grader.initials}</span>
        <div className="asg-card__head">
          <h2 className="t-h5 c-primary">Feedback from {def.grader.name}</h2>
          <p className="t-body-sm c-secondary">
            {wdDay(g.gradedAt)} at {hm(g.gradedAt)} · {g.commentsInPdf} comments in your PDF
          </p>
        </div>
      </div>
      <p className="t-body c-secondary">{g.summary}</p>
      <ul className="asg-points">
        {g.strengths.map((s) => (
          <li key={s} className="t-body-sm c-primary">
            <Icon name="checkCircleLink" />
            {s}
          </li>
        ))}
        {g.fixes.map((s) => (
          <li key={s} className="t-body-sm c-primary">
            <Icon name="feedbackLink" />
            {s}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Detail({ label, value, tone }: { label: string; value: string; tone?: 'warning' | 'error' }) {
  return (
    <div className="asg-detail">
      <p className="t-caption c-tertiary">{label}</p>
      <p className={`t-label ${tone ? `asg-detail--${tone}` : 'c-primary'}`}>{value}</p>
    </div>
  );
}

function FilesList({ def, title }: { def: AssignmentDef; title: string }) {
  return (
    <section className="asg-files">
      <h2 className="t-label c-primary">{title}</h2>
      {def.files.map((r) => (
        <ResourceItem key={r.id} resource={r} />
      ))}
    </section>
  );
}
