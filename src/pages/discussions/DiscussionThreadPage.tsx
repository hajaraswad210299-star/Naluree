import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon, LayeredCard, useToast } from '../../components/ui';
import { getCourseDetail } from '../../data/courseDetail';
import { allDiscussions, discussionPath, discussionReplies, discussionReplyCount, discussionTime, isFollowing, replyLabel, you, type Discussion, type DiscussionReply, type DiscussionState } from '../../data/discussions';
import { images } from '../../lib/assets';
import { readAttachment } from '../../lib/attachments';
import { enrolledCoursesOf, progressActions, settingsOf, useProgressState, withProgress } from '../../lib/progressStore';
import { CourseTag, DiscussionAvatar, DiscussionSort, VoteButton, spaceLabel } from './discussionUi';
import './discussions.css';

const replySorts = { oldest: 'Oldest first', newest: 'Newest first', votes: 'Most votes' } as const;

function ThreadImage({ thread }: { thread: Discussion }) {
  const [localImage, setLocalImage] = useState('');
  const isSeeded = thread.id === 'dual-axis-charts';
  useEffect(() => {
    if (!thread.hasScreenshot || isSeeded) return;
    let current = true;
    let url: string | undefined;
    void readAttachment('discussions', thread.id).then((file) => {
      if (!current) return;
      url = URL.createObjectURL(file);
      setLocalImage(url);
    }).catch(() => {});
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [thread.id, thread.hasScreenshot, isSeeded]);
  const source = isSeeded ? images.continueMedia : localImage;
  return source ? <img className="disc-thread-image" src={source} alt="Screenshot attached to the discussion" /> : null;
}

function Author({ person, at }: { person: Discussion['person']; at: number }) {
  const { profile } = settingsOf(useProgressState());
  return (
    <div className="disc-author">
      <DiscussionAvatar person={person} size={32} />
      <div><p className="t-label">{person.self ? `${profile.displayName} (you)` : person.name}</p>
        <p className="t-caption c-tertiary">{person.instructor ? 'Instructor' : 'Student'} · {discussionTime(at)}</p></div>
    </div>
  );
}

function PostActions({ reply, copy }: { reply: () => void; copy: () => void }) {
  return (
    <div className="disc-post-actions t-caption c-secondary">
      <button type="button" onClick={reply}><Icon name="discReply" size={14} /> Reply</button>
      <button type="button" onClick={copy}><Icon name="discCopy" size={14} /> Copy link</button>
    </div>
  );
}

function PostText({ body }: { body: string }) {
  return <div className="disc-post-paragraphs">{body.split(/\n\n/).map((paragraph, index) => (
    <p className="t-body disc-post-text" key={index}>{paragraph}</p>
  ))}</div>;
}

function ReplyCard({ item, state, accepted = false, referenced, reply, copy }: {
  item: DiscussionReply; state: DiscussionState; accepted?: boolean; referenced?: string; reply?: () => void; copy?: () => void;
}) {
  return (
    <article id={`reply-${item.id}`} className={`disc-post ${accepted ? 'disc-card disc-post--accepted' : 'disc-reply-row'}`}>
      <VoteButton state={state} id={item.id} score={item.score} title={`reply by ${item.person.name}`} />
      <div className="disc-post__body">
        {accepted && <div className="disc-tags">
          <span className="disc-tag disc-tag--answer t-label-sm"><Icon name="discAccepted" size={12} /> Accepted answer</span>
          <span className="disc-tag disc-tag--instructor t-label-sm">Instructor</span>
        </div>}
        <Author person={item.person} at={item.at} />
        {referenced && <p className="t-caption c-tertiary">Replying to {referenced}</p>}
        <PostText body={item.body} />
        {reply && copy && <PostActions reply={reply} copy={copy} />}
      </div>
    </article>
  );
}

function ThreadSidebar({ item, state, courseName, cover, lesson, completed, related }: {
  item: Discussion; state: DiscussionState; courseName: string; cover?: string; lesson?: string; completed: boolean; related: Discussion[];
}) {
  const followed = isFollowing(state, item.id);
  const status = item.answeredBy ? 'Answered by the instructor' : item.type === 'Question' && !item.person.instructor ? 'Waiting for instructor' : item.type;
  return (
    <aside className="disc-side">
      <LayeredCard className="disc-layer disc-about" footer={<><Icon name="discFollowNote" size={14} /><span className="t-body-sm c-secondary">{followed ? 'Following this discussion' : 'Follow to get a notification on new replies'}</span></>}>
        <h2 className="t-h5">About this thread</h2>
        <dl>
          <div><dt className="t-caption c-tertiary">Course space</dt><dd className="t-label"><Link to={`/discussions?course=${encodeURIComponent(item.courseId)}`}>{courseName}</Link></dd></div>
          <div><dt className="t-caption c-tertiary">Status</dt><dd className="t-label">{status}</dd></div>
          <div><dt className="t-caption c-tertiary">Activity</dt><dd className="t-label">{replyLabel(discussionReplyCount(state, item))} · {item.following + Number(followed)} following</dd></div>
        </dl>
      </LayeredCard>
      {item.lesson && <section className="disc-card disc-lesson">
        <div className="disc-lesson__cover">
          {cover && <img src={cover} alt="" />}
          {completed && <span className="disc-cover-label t-label-sm"><Icon name="checkboxCircleFill" size={14} /> Completed</span>}
        </div>
        <div className="disc-lesson__body">
          <div><p className="t-label">Lesson {item.lesson}{lesson && ` · ${lesson}`}</p><p className="t-caption c-tertiary">{courseName}</p></div>
          <Link to={`/courses/${item.courseId}/lessons/${item.lesson}`} className="btn t-button disc-btn-sm">Open lesson</Link>
        </div>
      </section>}
      {!!related.length && <section className="disc-card disc-related">
        <h2 className="t-h5">Related discussions</h2>
        {related.map((thread) => <Link to={discussionPath(thread.id)} key={thread.id}>
          <span className="t-label">{thread.title}</span>
          <span className="t-caption c-tertiary">{replyLabel(discussionReplyCount(state, thread))} · {spaceLabel(thread.courseId, courseName)}</span>
        </Link>)}
      </section>}
    </aside>
  );
}

function DiscussionThread({ item, state, topics }: { item: Discussion; state: DiscussionState; topics: Discussion[] }) {
  const progress = useProgressState();
  const { displayName } = settingsOf(progress).profile;
  const toast = useToast();
  const location = useLocation();
  const [sort, setSort] = useState<keyof typeof replySorts>('oldest');
  const [showAll, setShowAll] = useState(false);
  const [body, setBody] = useState(() => (location.state as { replyDraft?: string } | null)?.replyDraft ?? '');
  const [replyTo, setReplyTo] = useState<string>();
  const input = useRef<HTMLTextAreaElement>(null);
  const replyList = useRef<HTMLDivElement>(null);
  const course = getCourseDetail(item.courseId, enrolledCoursesOf(progress)) ?? getCourseDetail(item.courseId);
  const lesson = item.lessonTitle ?? course?.sections.flatMap((section) => section.lessons).find(({ number }) => number === item.lesson)?.title;
  const courseName = course?.course.title ?? spaceLabel(item.courseId);
  const followed = isFollowing(state, item.id);
  const replies = discussionReplies(state, item).sort((a, b) => sort === 'votes' ? (b.score + Number(state.votes[b.id] ?? false)) - (a.score + Number(state.votes[a.id] ?? false)) || a.at - b.at : sort === 'newest' ? b.at - a.at : a.at - b.at);
  const authorName = (person?: Discussion['person']) => person?.self ? displayName : person?.name;
  const nameOf = (id?: string) => authorName(id === 'original' ? item.person : id === item.accepted?.id ? item.accepted?.person : replies.find((reply) => reply.id === id)?.person);
  const breadcrumbBack = (location.state as { discussionReturn?: string } | null)?.discussionReturn;
  const back = breadcrumbBack === '/discussions' || breadcrumbBack?.startsWith('/discussions?') ? breadcrumbBack : '/discussions';
  const preferredRelated = ['stacked-area-charts', 'dashboard-kpis'];
  const related = topics.filter((topic) => topic.courseId === item.courseId && topic.id !== item.id && !topic.pinned)
    .sort((a, b) => Number(preferredRelated.includes(b.id)) - Number(preferredRelated.includes(a.id))).slice(0, 2);

  useEffect(() => {
    progressActions.markDiscussionSeen(item.id);
  }, [item.id]);

  useEffect(() => {
    if (!location.hash) {
      if ((location.state as { replyDraft?: string } | null)?.replyDraft) {
        input.current?.focus({ preventScroll: true });
        input.current?.scrollIntoView({ block: 'center' });
        return;
      }
      input.current?.closest('.main-panel__scroll')?.scrollTo({ top: 0 });
      return;
    }
    const anchor = location.hash.slice(1);
    const frame = requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(frame);
  }, [item.id, location.hash, location.state]);

  const copy = async (id?: string) => {
    const url = new URL(discussionPath(item.id), window.location.origin);
    if (id) url.hash = `reply-${id}`;
    try {
      await navigator.clipboard.writeText(url.href);
      toast('Link copied');
    } catch {
      toast('Could not copy the link');
    }
  };

  const startReply = (id: string) => {
    setReplyTo(id);
    input.current?.focus();
  };

  return (
    <PageFrame topBar={<TopBar crumbs={[{ label: 'Community' }, { label: 'Discussions', to: back }, { label: item.shortTitle ?? item.title }]} />}>
      <div className="disc-page">
        <header className="disc-heading">
          <div><h1 className="t-h3">{item.title}</h1><p className="t-body-sm c-secondary">{courseName} · {item.type === 'Question' ? 'asked by' : 'posted by'} {authorName(item.person)} {discussionTime(item.at)} · {replyLabel(discussionReplyCount(state, item))}</p></div>
          <button type="button" className="btn t-button disc-follow" aria-pressed={followed} onClick={() => progressActions.toggleDiscussionFollow(item.id)}>
            <Icon name={followed ? 'bookmarkFill' : 'discFollow'} /> {followed ? 'Following' : 'Follow'}
          </button>
        </header>
        <div className="disc-layout">
          <section className="disc-list-main" aria-label="Discussion thread">
            <article className="disc-card disc-post">
              <VoteButton state={state} id={item.id} score={item.score} title={item.title} />
              <div className="disc-post__body">
                <Author person={item.person} at={item.at} />
                <PostText body={item.body} />
                <ThreadImage thread={item} />
                <div className="disc-tags"><CourseTag id={item.courseId} label={courseName} />
                  {item.lesson && <Link to={`/courses/${item.courseId}/lessons/${item.lesson}`} className="disc-tag t-label-sm">Lesson {item.lesson}</Link>}
                </div>
                <PostActions reply={() => startReply('original')} copy={() => void copy()} />
              </div>
            </article>
            {item.accepted && <ReplyCard item={item.accepted} state={state} accepted reply={() => startReply(item.accepted!.id)} copy={() => void copy(item.accepted!.id)} />}
            <div className="disc-replies-header" ref={replyList}>
              <h2 className="t-h5">{item.accepted ? `${discussionReplyCount(state, item) - 1} more ${discussionReplyCount(state, item) === 2 ? 'reply' : 'replies'}` : replyLabel(discussionReplyCount(state, item))}</h2>
              {replies.length > 1 && <DiscussionSort choices={replySorts} value={sort} change={setSort} />}
            </div>
            {!!item.historicalReplies && <p className="t-caption c-tertiary">{item.historicalReplies} earlier {item.historicalReplies === 1 ? 'reply is' : 'replies are'} included in the demo count.</p>}
            {!!replies.length && <div className="disc-card disc-reply-list">
              {(showAll || location.hash ? replies : replies.slice(0, 3)).map((reply) => <ReplyCard item={reply} key={reply.id} state={state} referenced={nameOf(reply.replyTo)} />)}
              {!showAll && !location.hash && replies.length > 3 && <div className="disc-show-more"><button type="button" className="btn t-button disc-btn-sm" onClick={() => setShowAll(true)}>Show {replies.length - 3} more {replies.length === 4 ? 'reply' : 'replies'}</button></div>}
            </div>}
            <form className="disc-card disc-reply-form" onSubmit={(event) => {
              event.preventDefault();
              if (!body.trim()) return;
              try {
                progressActions.addDiscussionReply(item.id, body.trim(), replyTo);
              } catch {
                toast('Reply could not be saved');
                return;
              }
              setBody('');
              setReplyTo(undefined);
              setSort('newest');
              replyList.current?.scrollIntoView({ block: 'start' });
              toast('Reply posted');
            }}>
              <DiscussionAvatar person={you} size={40} />
              <div>
                {replyTo && <div className="disc-reply-context t-caption c-secondary">Replying to {nameOf(replyTo)} <button type="button" aria-label="Clear reply reference" onClick={() => setReplyTo(undefined)}><Icon name="closeSecondary" size={14} /></button></div>}
                <textarea ref={input} className="disc-control t-body" rows={1} aria-label="Write a reply" placeholder="Write a reply…" value={body}
                  onChange={(event) => setBody(event.currentTarget.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} />
              </div>
              <button type="submit" className="btn btn--primary t-button" disabled={!body.trim()}><Icon name="msgSend" /> Reply</button>
            </form>
          </section>
          <ThreadSidebar item={item} state={state} courseName={courseName} cover={course?.course.cover} lesson={lesson}
            completed={Boolean(course && item.lesson && withProgress(course, progress).completedLessons >= item.lesson)} related={related} />
        </div>
      </div>
    </PageFrame>
  );
}

export function DiscussionThreadPage() {
  const { threadId = '' } = useParams();
  const state = useProgressState().discussions;
  const topics = allDiscussions(state);
  const item = topics.find(({ id }) => id === threadId);
  if (item) return <DiscussionThread key={item.id} item={item} state={state} topics={topics} />;
  return (
    <PageFrame topBar={<TopBar crumbs={[{ label: 'Community' }, { label: 'Discussions', to: '/discussions' }, { label: 'Thread unavailable' }]} />}>
      <div className="disc-page"><h1 className="t-h3">Discussion unavailable</h1><div><Link className="btn t-button" to="/discussions">Back to discussions</Link></div></div>
    </PageFrame>
  );
}

