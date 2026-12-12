import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../../components/ui';
import type { Announcement, CourseDetail, Thread } from '../../data/courseDetail';
import { currentUser, demoNow } from '../../data/dashboard';
import { asCourseThread, discussionPath } from '../../data/discussions';
import { formatRelativeDay } from '../../lib/format';
import { progressActions, useProgressState } from '../../lib/progressStore';
import { ResourceItem } from './SideCards';

function Initials({ children, tone = 'cyan' }: { children: string; tone?: 'cyan' | 'blue' }) {
  return <span className={`avatar-initials avatar-initials--${tone} t-label-sm`}>{children}</span>;
}

function EmptyPanel({ title, body }: { title: string; body: string }) {
  return (
    <div className="panel-empty">
      <p className="t-label c-primary">{title}</p>
      <p className="t-body-sm c-tertiary">{body}</p>
    </div>
  );
}

export function AnnouncementsPanel({ items }: { items: Announcement[] }) {
  if (items.length === 0) return <EmptyPanel title="No announcements yet" body="Updates from your instructor will show up here." />;
  return (
    <ul className="panel-list">
      {items.map((a) => (
        <li key={a.id} className="panel-card">
          <div className="panel-card__head">
            <Initials>{a.author.split(' ').filter((w) => !w.endsWith('.')).map((w) => w[0]).join('')}</Initials>
            <div className="panel-card__who">
              <span className="t-label c-primary">{a.author}</span>
              <span className="t-caption c-tertiary">Instructor · {formatRelativeDay(a.postedAt, demoNow)}</span>
            </div>
          </div>
          <h3 className="t-h5 c-primary">{a.title}</h3>
          <p className="t-body c-secondary">{a.body}</p>
        </li>
      ))}
    </ul>
  );
}

export function ResourcesPanel({ detail }: { detail: CourseDetail }) {
  if (detail.resources.length === 0) return <EmptyPanel title="No resources" body="This course has no downloads or links yet." />;
  return (
    <div className="resources-grid">
      {detail.resources.map((r) => (
        <ResourceItem key={r.id} resource={r} />
      ))}
    </div>
  );
}

export function DiscussionPanel({
  threads: initialThreads,
  courseId,
  focusRequest,
  currentLesson,
}: {
  threads: Thread[];
  courseId: string;
  focusRequest: number;
  currentLesson: number;
}) {
  const toast = useToast();
  const discussionState = useProgressState().discussions;
  const localPosts = discussionState.posts.filter((post) => post.courseId === courseId);
  const threads = [...localPosts.map((post) => asCourseThread(discussionState, post)), ...initialThreads];
  const [text, setText] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (focusRequest === 0) return;
    composerRef.current?.focus();
    composerRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [focusRequest]);

  const post = () => {
    const body = text.trim();
    if (!body) return;
    const [first, ...rest] = body.split('\n');
    try {
      progressActions.startDiscussion({
        id: crypto.randomUUID(),
        courseId,
        lesson: currentLesson,
        type: 'Question',
        title: first.length > 80 ? `${first.slice(0, 77)}…` : first,
        body: rest.join('\n').trim() || first,
      }, true);
    } catch {
      toast('Question could not be saved');
      return;
    }
    setText('');
    toast('Question posted to the discussion');
  };

  return (
    <div className="discussion">
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          post();
        }}
      >
        <Initials tone="blue">{currentUser.fullName.split(' ').map((w) => w[0]).join('')}</Initials>
        <div className="composer__body">
          <textarea
            ref={composerRef}
            className="composer__input t-body"
            placeholder={`Ask about lesson ${currentLesson} or anything in this course…`}
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) post();
            }}
          />
          <div className="composer__actions">
            <span className="t-caption c-tertiary">Ctrl + Enter to post</span>
            <button type="submit" className="btn btn--primary t-button" disabled={!text.trim()}>
              Post question
            </button>
          </div>
        </div>
      </form>

      {threads.length === 0 ? (
        <EmptyPanel title="No questions yet" body="Be the first to ask something about this course." />
      ) : (
        <ul className="panel-list">
          {threads.map((t) => {
            const open = expanded === t.id;
            return (
              <li key={t.id}>
                <button className="thread" aria-expanded={open} onClick={() => setExpanded(open ? null : t.id)}>
                  <Initials>{t.initials}</Initials>
                  <span className="thread__main">
                    <span className="thread__title t-label c-primary">{t.title}</span>
                    <span className={`t-body-sm c-secondary ${open ? '' : 'thread__body--clamp'}`}>{t.body}</span>
                    <span className="t-caption c-tertiary">
                      {t.author}
                      {t.lesson ? ` · Lesson ${t.lesson}` : ''} · {formatRelativeDay(t.postedAt, demoNow)} ·{' '}
                      {t.replies === 1 ? '1 reply' : `${t.replies} replies`}
                    </span>
                  </span>
                  {t.resolved && <span className="thread__resolved t-caption">Answered</span>}
                </button>
                {open && localPosts.some(({ id }) => id === t.id) && (
                  <Link to={discussionPath(t.id)} className="btn t-button">Open thread</Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
