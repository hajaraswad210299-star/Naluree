import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon, useToast } from '../../components/ui';
import {
  formatClock,
  getCourseDetail,
  getLessonContent,
  type CourseDetail,
  type LessonContent,
} from '../../data/courseDetail';
import { isLessonDone, lessonKey, progressActions, settingsOf, useEnrolledCourseProgress, useProgressState, type LessonNote } from '../../lib/progressStore';
import { getAssignmentForLesson } from '../../data/assignments';
import { Curriculum } from '../course-home/Curriculum';
import { ResourceItem } from '../course-home/SideCards';
import { DiscussionPanel } from '../course-home/TabPanels';
import { VideoPlayer, type PlayerHandle } from './VideoPlayer';
import '../course-home/course-home.css';
import './lesson.css';

const tabKeys = ['overview', 'transcript', 'notes', 'discussion'] as const;
type TabKey = (typeof tabKeys)[number];
const typeLabel = { video: 'Video', quiz: 'Quiz', assignment: 'Assignment' } as const;

export function LessonPage() {
  const { courseId = '', lessonNumber = '' } = useParams();
  const detail = useEnrolledCourseProgress(courseId, getCourseDetail);
  const n = Number(lessonNumber);
  const content = detail ? getLessonContent(detail, n) : null;
  if (!detail || !content) {
    return (
      <PageFrame topBar={<TopBar crumbs={[{ label: 'Courses', to: '/courses' }, { label: 'Lesson not found' }]} />}>
        <div className="course-home">
          <div className="panel-empty panel-empty--page">
            <p className="t-h5 c-primary">Lesson not found</p>
            <p className="t-body-sm c-tertiary">This lesson does not exist in the course, or the link is out of date.</p>
            <Link to={detail ? `/courses/${courseId}` : '/courses'} className="btn t-button">
              {detail ? 'Back to the course' : 'Back to my courses'}
            </Link>
          </div>
        </div>
      </PageFrame>
    );
  }
  // Keyed by lesson so the player and tabs start fresh on every lesson.
  return <Lesson key={`${courseId}/${n}`} detail={detail} content={content} />;
}

function Lesson({ detail, content }: { detail: CourseDetail; content: LessonContent }) {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const progress = useProgressState();
  const { learning } = settingsOf(progress);
  const [willAutoplay, setWillAutoplay] = useState(false);
  const [params, setParams] = useSearchParams();
  const playerRef = useRef<PlayerHandle>(null);
  const { course } = detail;
  const { lesson, section } = content;
  const total = detail.sections.reduce((c, s) => c + s.lessons.length, 0);
  const key = lessonKey(course.id, lesson.number);
  const done = isLessonDone(detail, progress, lesson.number);
  const courseFinished = detail.completedLessons === total;
  const completePath = `/courses/${course.id}/complete`;
  const notes: LessonNote[] = progress.notes[key] ?? content.seedNotes;
  const extraPosts = progress.discussions.posts.filter((post) => post.courseId === course.id).length;
  // Index of the transcript line under the playhead; only changes when the line does.
  const [activeLine, setActiveLine] = useState(-1);
  const onTime = useCallback(
    (sec: number) => {
      let i = -1;
      content.transcript.forEach((l, j) => {
        if (l.at <= sec) i = j;
      });
      setActiveLine(i);
    },
    [content.transcript],
  );

  const tabParam = params.get('tab') as TabKey | null;
  const tab: TabKey = tabParam && tabKeys.includes(tabParam) ? tabParam : 'overview';
  const setTab = (k: TabKey) =>
    setParams(
      (p) => {
        if (k === 'overview') p.delete('tab');
        else p.set('tab', k);
        return p;
      },
      { replace: true },
    );

  const lessonUrl = (num: number) => `/courses/${course.id}/lessons/${num}`;
  const next = lesson.number < total ? lesson.number + 1 : null;
  const prev = lesson.number > 1 ? lesson.number - 1 : null;
  const nextTitle = next ? detail.sections.flatMap((s) => s.lessons).find((l) => l.number === next)?.title : null;
  const nextUrl = next ? lessonUrl(next) : undefined;
  const nextType = next ? detail.sections.flatMap((s) => s.lessons).find((l) => l.number === next)?.type : undefined;

  useEffect(() => {
    if (!willAutoplay || !nextUrl || !learning.autoplay) return;
    const timer = window.setTimeout(() => navigate(nextUrl, { state: { autoplay: nextType === 'video' } }), 5000);
    return () => window.clearTimeout(timer);
  }, [willAutoplay, nextUrl, nextType, learning.autoplay, navigate]);

  const complete = useCallback(() => {
    if (progressActions.completeLesson(course.id, lesson.number, lesson.minutes)) {
      toast(`Lesson ${lesson.number} complete`);
    }
  }, [lesson.number, lesson.minutes, course.id, toast]);

  const onProgress = useCallback(
    (sec: number) => {
      progressActions.savePosition(course.id, lesson.number, sec);
      // Watching 90% counts as finishing, the way most players report completion.
      if (sec >= content.durationSec * 0.9) complete();
    },
    [course.id, lesson.number, content.durationSec, complete],
  );

  const seek = (sec: number) => playerRef.current?.seek(sec);
  const initialTime = progress.positions[key] ?? (done ? 0 : content.startAt);

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: 'overview', label: 'Overview' },
    ...(content.transcript.length ? [{ key: 'transcript' as const, label: 'Transcript' }] : []),
    { key: 'notes', label: 'Notes', count: notes.length },
    { key: 'discussion', label: 'Discussion', count: detail.discussionCount + extraPosts },
  ];

  return (
    <PageFrame
      topBar={
        <TopBar
          crumbs={[
            { label: 'Courses', to: '/courses' },
            { label: course.title, to: `/courses/${course.id}` },
            { label: `Lesson ${lesson.number}` },
          ]}
        />
      }
    >
      <div className="course-home lesson-page">
        <div className="ch-layout">
          <div className="lesson-main">
            {lesson.type === 'video' ? (
              <VideoPlayer
                ref={playerRef}
                poster={course.cover}
                label={`Lesson ${lesson.number} of ${total}`}
                duration={content.durationSec}
                initialTime={initialTime}
                transcript={content.transcript}
                onProgress={onProgress}
                initialRate={learning.speed}
                showSubtitles={learning.subtitles === 'en'}
                initialPlaying={(location.state as { autoplay?: boolean } | null)?.autoplay === true && initialTime < content.durationSec}
                onEnded={() => { complete(); if (next && learning.autoplay) setWillAutoplay(true); }}
                onTime={onTime}
                endSlot={
                  <div className="player-end">
                    <p className="t-label-sm player-end__eyebrow">Lesson complete</p>
                    {next ? (
                      <>
                        <p className="t-h4">Up next: {nextTitle}</p>
                        <div className="player-end__actions">
                          <button className="btn t-button" onClick={() => { setWillAutoplay(false); seek(0); }}>
                            Replay
                          </button>
                          <button className="btn btn--primary t-button" onClick={() => navigate(lessonUrl(next))}>
                            Next lesson
                            <Icon name="arrowRightWhite" />
                          </button>
                        </div>
                        {willAutoplay && <button className="btn t-button" onClick={() => setWillAutoplay(false)}>Cancel autoplay</button>}
                      </>
                    ) : (
                      <>
                        <p className="t-h4">You finished the last lesson</p>
                        <div className="player-end__actions">
                          <button className="btn btn--primary t-button" onClick={() => navigate(courseFinished ? completePath : `/courses/${course.id}`)}>
                            {courseFinished ? 'Finish course' : 'Review remaining lessons'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                }
              />
            ) : (
              <ActivityStage detail={detail} content={content} total={total} onComplete={complete} />
            )}

            <div className="lesson-title-row">
              <div className="lesson-title-row__text">
                <h1 className="t-h3 c-primary truncate">{lesson.title}</h1>
                <p className="t-body-sm c-secondary">
                  {section.title} · {typeLabel[lesson.type]} · {lesson.minutes} min
                  {done && <span className="lesson-done-tag"> · Completed</span>}
                </p>
              </div>
              <button className="btn t-button" disabled={!prev} onClick={() => prev && navigate(lessonUrl(prev))}>
                <Icon name="arrowLeftLine" />
                Previous
              </button>
              {next ? (
                <button className="btn btn--primary t-button" onClick={() => navigate(lessonUrl(next))}>
                  Next lesson
                  <Icon name="arrowRightWhite" />
                </button>
              ) : (
                done && !courseFinished
                  ? <Link className="btn t-button" to={`/courses/${course.id}`}>Review remaining lessons</Link>
                  : <button className="btn btn--primary t-button" disabled={!courseFinished} onClick={() => navigate(completePath)}>
                      Finish course
                      <Icon name="arrowRightWhite" />
                    </button>
              )}
            </div>

            <div className="tabs" role="tablist" aria-label="Lesson sections">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  id={`tab-${t.key}`}
                  aria-selected={tab === t.key}
                  aria-controls={`panel-${t.key}`}
                  className={`tab ${tab === t.key ? 'is-active' : ''}`}
                  onClick={() => setTab(t.key)}
                >
                  <span className="t-label">{t.label}</span>
                  {t.count !== undefined && t.count > 0 && <span className="tab__count t-label-sm">{t.count}</span>}
                </button>
              ))}
            </div>

            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
              {tab === 'overview' && (
                <div className="lesson-overview">
                  <p className="t-body c-secondary">{content.description}</p>
                  {content.keyPoints.length > 0 && (
                    <div className="key-points">
                      <p className="t-label c-primary">In this lesson</p>
                      {content.keyPoints.map((p) => (
                        <button key={p.at} className="key-point" onClick={() => seek(p.at)}>
                          <span className="time-chip t-caption">{formatClock(p.at)}</span>
                          <span className="t-body-sm c-primary">{p.text}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {content.resource && <ResourceItem resource={content.resource} />}
                </div>
              )}
              {tab === 'transcript' && (
                <ol className="transcript">
                  {content.transcript.map((line, i) => {
                    const active = lesson.type === 'video' && i === activeLine;
                    return (
                      <li key={line.at}>
                        <button className={`transcript__line ${active ? 'is-active' : ''}`} onClick={() => seek(line.at)}>
                          <span className="time-chip t-caption">{formatClock(line.at)}</span>
                          <span className="t-body c-primary">{line.text}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
              {tab === 'notes' && (
                <NotesPanel
                  notes={notes}
                  canStamp={lesson.type === 'video'}
                  currentTime={() => playerRef.current?.time() ?? 0}
                  onSeek={seek}
                  onChange={(list) => progressActions.setNotes(course.id, lesson.number, list)}
                />
              )}
              {tab === 'discussion' && (
                <DiscussionPanel
                  threads={detail.threads}
                  courseId={course.id}
                  focusRequest={0}
                  currentLesson={lesson.number}
                />
              )}
            </div>
          </div>

          <aside className="lesson-side">
            <Curriculum detail={detail} activeLesson={lesson.number} />
          </aside>
        </div>
      </div>
    </PageFrame>
  );
}

/** Quiz and assignment lessons have no video: the stage hands off to the activity instead. */
function ActivityStage({
  detail,
  content,
  total,
  onComplete,
}: {
  detail: CourseDetail;
  content: LessonContent;
  total: number;
  onComplete: () => void;
}) {
  const navigate = useNavigate();
  const { lesson } = content;
  const isQuiz = lesson.type === 'quiz';
  const assignment = isQuiz ? null : getAssignmentForLesson(detail.course.id, lesson.number);
  const store = useProgressState();
  const done = isLessonDone(detail, store, lesson.number);
  const asgStatus = assignment ? (store.assignments[assignment.id] ?? assignment.seed).status : null;
  const sent = asgStatus ? asgStatus !== 'draft' : done;
  const href = isQuiz
    ? `/courses/${detail.course.id}/lessons/${lesson.number}/quiz${done ? '/result' : ''}`
    : assignment
      ? `/assignments/${assignment.id}`
      : `/assignments?course=${detail.course.id}`;
  return (
    <div className="player activity-stage">
      <img className="player__poster" src={detail.course.cover} alt="" />
      <div className="activity-stage__shade" />
      <div className="player__pill t-label-sm">
        <Icon name={isQuiz ? 'typeQuiz' : 'typeAssignment'} size={14} />
        Lesson {lesson.number} of {total}
      </div>
      <div className="activity-stage__card">
        <p className="t-label-sm c-tertiary">{isQuiz ? 'Quiz' : 'Assignment'}</p>
        <p className="t-h4 c-primary">{lesson.title}</p>
        <p className="t-body-sm c-secondary">
          {(isQuiz ? done : sent)
            ? isQuiz
              ? `Passed${lesson.note ? ` · ${lesson.note}` : ''}`
              : 'Submitted'
            : isQuiz
              ? `${lesson.minutes} min · pass with 70% to unlock the certificate`
              : `${lesson.note ? `${lesson.note[0].toUpperCase()}${lesson.note.slice(1)} · ` : ''}submit a PDF`}
        </p>
        <div className="player-end__actions">
          <button className="btn btn--primary t-button" onClick={() => navigate(href, { state: { from: 'course' } })}>
            {isQuiz ? (done ? 'Review answers' : 'Start quiz') : sent ? 'View submission' : 'Open assignment'}
          </button>
          {!done && lesson.number < total && (
            <button className="btn t-button" onClick={onComplete}>
              Mark as done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function NotesPanel({
  notes,
  canStamp,
  currentTime,
  onSeek,
  onChange,
}: {
  notes: LessonNote[];
  canStamp: boolean;
  currentTime: () => number;
  onSeek: (sec: number) => void;
  onChange: (notes: LessonNote[]) => void;
}) {
  const toast = useToast();
  const [text, setText] = useState('');
  const [stamp, setStamp] = useState<number | null>(null);
  const save = () => {
    const body = text.trim();
    if (!body) return;
    onChange([...notes, { id: `n${Date.now()}`, at: stamp ?? Math.floor(currentTime()), text: body }]);
    setText('');
    setStamp(null);
    toast('Note saved');
  };
  return (
    <div className="discussion">
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        {canStamp && <span className="time-chip t-caption">{formatClock(stamp ?? Math.floor(currentTime()))}</span>}
        <div className="composer__body">
          <textarea
            className="composer__input t-body"
            rows={2}
            placeholder="Write a note. It is pinned to this moment in the video."
            value={text}
            onFocus={() => setStamp(Math.floor(currentTime()))}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save();
            }}
          />
          <div className="composer__actions">
            <span className="t-caption c-tertiary">Notes are private to you</span>
            <button type="submit" className="btn btn--primary t-button" disabled={!text.trim()}>
              Save note
            </button>
          </div>
        </div>
      </form>
      {notes.length === 0 ? (
        <div className="panel-empty">
          <p className="t-label c-primary">No notes yet</p>
          <p className="t-body-sm c-tertiary">Notes you write while watching show up here with their timestamp.</p>
        </div>
      ) : (
        <ul className="panel-list">
          {notes.map((note) => (
            <li key={note.id} className="note">
              <button className="time-chip t-caption" onClick={() => onSeek(note.at)} aria-label={`Jump to ${formatClock(note.at)}`}>
                {formatClock(note.at)}
              </button>
              <p className="t-body c-primary note__text">{note.text}</p>
              <button
                className="icon-btn note__delete"
                aria-label="Delete note"
                title="Delete note"
                onClick={() => {
                  onChange(notes.filter((x) => x.id !== note.id));
                  toast('Note deleted');
                }}
              >
                <Icon name="deleteBin" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
