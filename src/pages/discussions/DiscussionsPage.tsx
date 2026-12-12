import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon, LayeredCard, useToast } from '../../components/ui';
import { demoNow } from '../../data/dashboard';
import { allDiscussions, discussionPath, discussionReplyCount, discussionScore, discussionSpaces, discussionTime, isFollowing, kevin, nadia, replyLabel, you, type Discussion, type DiscussionState } from '../../data/discussions';
import type { EnrolledCourse } from '../../data/courses';
import { formatMonthDay, formatShortDate } from '../../lib/format';
import { enrolledCoursesOf, settingsOf, useProgressState } from '../../lib/progressStore';
import { DiscussionAvatar, DiscussionSort, ThreadTags, VoteButton } from './discussionUi';
import { StartDiscussion } from './StartDiscussion';
import './discussions.css';

const views = { all: 'All', following: 'Following', mine: 'My posts' } as const;
const sorts = { latest: 'Latest', votes: 'Most votes', replies: 'Most replies' } as const;
const dayMs = 86_400_000;
const demoDay = new Date(demoNow.getFullYear(), demoNow.getMonth(), demoNow.getDate()).getTime();
const weekStart = new Date(demoDay - ((demoNow.getDay() + 6) % 7) * dayMs);
const weekEnd = new Date(weekStart.getTime() + 6 * dayMs);
type ListState = { discussionReturn: string };

function ThreadRow({ item, state, back, myPosts, courseName }: { item: Discussion; state: DiscussionState; back: ListState; myPosts: boolean; courseName?: string }) {
  const created = myPosts && item.at >= demoDay - 5 * dayMs && item.at < demoDay - dayMs
    ? formatShortDate(new Date(item.at)) : discussionTime(item.at);
  const link = discussionPath(item.id);
  return (
    <article className="disc-thread-row">
      <VoteButton state={state} id={item.id} score={item.score} title={item.title} />
      <div className="disc-row-body">
        <ThreadTags thread={item} courseName={courseName} />
        <h3 className="t-label"><Link to={link} state={back}>{item.title}</Link></h3>
        <p className="t-body-sm c-secondary disc-excerpt">{item.excerpt ?? item.body}</p>
        <div className="disc-row-meta">
          <DiscussionAvatar person={item.person} />
          <p className="t-caption c-tertiary">{item.person.self ? 'You' : item.person.name} · {created}</p>
          <Link to={link} state={back} className="disc-row-replies t-body-sm c-secondary" aria-label={`Read ${replyLabel(discussionReplyCount(state, item))} on ${item.title}`}>
            <Icon name="discReplies" size={14} /> {replyLabel(discussionReplyCount(state, item))}
          </Link>
        </div>
      </div>
    </article>
  );
}

function PinnedThread({ item, state, cover, back }: { item: Discussion; state: DiscussionState; cover?: string; back: ListState }) {
  return (
    <article className="disc-pinned">
      <div className="disc-pinned__cover">
        {cover && <img src={cover} alt="" />}
        <span className="disc-cover-label t-label-sm"><Icon name="discPin" size={14} /> Pinned</span>
      </div>
      <div className="disc-pinned__body">
        <ThreadTags thread={item} />
        <h2 className="t-h5"><Link to={discussionPath(item.id)} state={back}>{item.title}</Link></h2>
        <div className="disc-row-meta">
          <DiscussionAvatar person={item.person} />
          <p className="t-body-sm c-secondary">{item.person.name} · {discussionTime(item.at, true)} · {discussionReplyCount(state, item)} questions so far</p>
          <Link to={discussionPath(item.id)} state={back} className="btn t-button disc-btn-sm">Open thread <Icon name="arrowRightLine" /></Link>
        </div>
      </div>
    </article>
  );
}

function DiscussionSidebar({ courses, courseId, setCourse, state, topics }: { courses: EnrolledCourse[]; courseId: string; setCourse: (id: string) => void; state: DiscussionState; topics: Discussion[] }) {
  const { privacy } = settingsOf(useProgressState());
  const ordered = [...discussionSpaces.flatMap((space) => {
    const course = courses.find((course) => course.id === space.id);
    const viewed = topics.filter((item) => item.courseId === space.id && !item.person.self && item.at >= demoNow.getTime() - 5 * dayMs && state.seen[item.id]).length;
    return course ? [{ course, dot: space.dot, unread: Math.max(0, space.recent - viewed) }] : [];
  }), ...courses.filter((course) => !discussionSpaces.some((space) => space.id === course.id)).map((course) => ({ course, dot: 'progressDotTableau' as const, unread: 0 }))];
  const unread = ordered.reduce((sum, item) => sum + item.unread, 0);
  const allReplies = topics.flatMap((item) => [...(item.replies ?? []), ...(state.replies[item.id] ?? [])]);
  const myReplies = allReplies.filter(({ person }) => person.self);
  const postCount = topics.filter((topic) => topic.person.self).length;
  const myHelpful = myReplies.reduce((sum, reply) => sum + discussionScore(state, reply.id, reply.score), 23);
  const helpers = [{ person: nadia, votes: 14 }, { person: kevin, votes: 11 }, { person: you, votes: 9 }]
    .filter(({ person }) => privacy.helpers || !person.self)
    .map((item) => ({ ...item, votes: item.votes + allReplies.filter((reply) => reply.person.name === item.person.name && state.votes[reply.id]).length }))
    .sort((a, b) => b.votes - a.votes);
  return (
    <aside className="disc-side">
      <section className="disc-card disc-spaces">
        <header className="disc-side-header"><h2 className="t-h5">Course spaces</h2><p className="t-body-sm c-secondary">New posts since your last visit</p></header>
        <button className="disc-space" aria-pressed={!courseId} onClick={() => setCourse('')}>
          <Icon name="discSpaces" /><span className="t-body-sm">All courses</span><span className="t-caption c-tertiary">{unread} new</span>
        </button>
        {ordered.map(({ course, dot, unread }) => (
          <button key={course.id} className="disc-space" aria-pressed={courseId === course.id} onClick={() => setCourse(course.id)}>
            <Icon name={dot} size={8} /><span className="t-body-sm">{course.title}</span>
            <span className="t-caption c-tertiary">{course.progress >= 100 ? 'Completed' : `${unread} new`}</span>
          </button>
        ))}
      </section>
      <section className="disc-card disc-helpers">
        <header className="disc-side-header"><h2 className="t-h5">Top helpers this week</h2><p className="t-body-sm c-secondary">Helpful votes on replies, {formatMonthDay(weekStart)}–{weekStart.getMonth() === weekEnd.getMonth() ? weekEnd.getDate() : formatMonthDay(weekEnd)}</p></header>
        <ol>
          {helpers.map(({ person, votes }, index) => <li className="disc-helper" key={person.name}>
            <span className="t-caption c-tertiary">{index + 1}</span><DiscussionAvatar person={person} size={32} />
            <span className="t-body-sm">{person.self ? 'You' : person.name}</span><span className="t-label-sm">{votes} votes</span>
          </li>)}
        </ol>
      </section>
      <LayeredCard className="disc-layer" footer={
        <Link to={discussionPath('cte-vs-subquery')} className="disc-activity-link t-body-sm c-secondary"><Icon name="discActivity" size={14} /> Maya Lestari answered your SQL question</Link>
      }>
        <h2 className="t-h5">Your activity</h2>
        <dl className="disc-activity">
          {[[postCount, 'Posts'], [11 + myReplies.length, 'Replies'], [myHelpful, 'Helpful votes']].map(([value, label]) => (
            <div key={label}><dt className="t-h4">{value}</dt><dd className="t-caption c-tertiary">{label}</dd></div>
          ))}
        </dl>
      </LayeredCard>
    </aside>
  );
}

export function DiscussionsPage() {
  const progress = useProgressState();
  const state = progress.discussions;
  const courses = enrolledCoursesOf(progress).map((course) =>
    (progress.completed[course.id] ?? 0) >= course.lessons ? { ...course, progress: 100 } : course);
  const [params, setParams] = useSearchParams();
  const pendingParams = useRef(params);
  useLayoutEffect(() => { pendingParams.current = params; }, [params]);
  const navigate = useNavigate();
  const toast = useToast();
  const [start, setStart] = useState(false);
  const startButton = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => { setStart(false); requestAnimationFrame(() => startButton.current?.focus()); }, []);
  const query = params.get('q') ?? '';
  const courseId = params.get('course') ?? '';
  const viewParam = params.get('view');
  const sortParam = params.get('sort');
  const view = viewParam === 'following' || viewParam === 'mine' ? viewParam : 'all';
  const sort = sortParam === 'votes' || sortParam === 'replies' ? sortParam : 'latest';
  const topics = allDiscussions(state);
  const enrolled = new Set(courses.map((course) => course.id));
  const queryText = query.trim().toLowerCase();
  const isVisible = (item: Discussion) => (enrolled.has(item.courseId) || item.person.self) &&
    (!courseId || item.courseId === courseId) &&
    (view !== 'mine' || item.person.self) && (view !== 'following' || isFollowing(state, item.id)) &&
    (!queryText || [item.title, item.body, item.person.name, courses.find(({ id }) => id === item.courseId)?.title].some((field) => field?.toLowerCase().includes(queryText)));
  const visible = topics.filter(isVisible);
  const pinned = view === 'all' ? visible.find((item) => item.pinned) : undefined;
  const lastActivity = (item: Discussion) => Math.max(item.at, item.activityAt ?? 0, item.accepted?.at ?? 0, item.replies?.at(-1)?.at ?? 0, state.replies[item.id]?.at(-1)?.at ?? 0);
  const sorted = visible.filter((item) => item !== pinned).sort((a, b) => {
    if (sort === 'votes') return discussionScore(state, b.id, b.score) - discussionScore(state, a.id, a.score) || lastActivity(b) - lastActivity(a);
    if (sort === 'replies') return discussionReplyCount(state, b) - discussionReplyCount(state, a) || lastActivity(b) - lastActivity(a);
    return lastActivity(b) - lastActivity(a);
  });
  const updateParam = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(pendingParams.current);
    if (value) next.set(key, value);
    else next.delete(key);
    pendingParams.current = next;
    setParams(next, { replace });
  };
  const back = { discussionReturn: `/discussions${params.size ? `?${params}` : ''}` };

  return (
    <PageFrame topBar={<TopBar crumbs={[{ label: 'Community' }, { label: 'Discussions' }]} />}>
      <div className="disc-page">
        <header className="disc-heading">
          <div><h1 className="t-h3">Discussions</h1><p className="t-body-sm c-secondary">Questions and ideas from people in your {courses.length} {courses.length === 1 ? 'course' : 'courses'}</p></div>
          <button ref={startButton} className="btn btn--primary t-button" onClick={() => setStart(true)} disabled={!courses.length}><Icon name="discStart" /> Start a discussion</button>
        </header>
        <div className="disc-layout">
          <section className="disc-list-main" aria-label="Discussions feed">
            <div className="disc-toolbar">
              <label className="search-field disc-search">
                <Icon name="searchInput" />
                <input type="search" className="t-body" placeholder="Search discussions" aria-label="Search discussions" value={query}
                  onChange={(event) => updateParam('q', event.currentTarget.value, true)}
                  onKeyDown={(event) => { if (event.key === 'Escape') updateParam('q', '', true); }} />
              </label>
              <div className="seg-tabs disc-tabs" role="group" aria-label="Discussion view">
                {(Object.keys(views) as (keyof typeof views)[]).map((key) => (
                  <button type="button" className={`seg-tab t-label-sm ${key === view ? 'is-active' : ''}`} aria-pressed={key === view}
                    onClick={() => updateParam('view', key === 'all' ? '' : key)} key={key}>{views[key]}</button>
                ))}
              </div>
              <DiscussionSort choices={sorts} value={sort} change={(value) => updateParam('sort', value === 'latest' ? '' : value)} />
            </div>
            {pinned && <PinnedThread item={pinned} state={state} cover={courses.find(({ id }) => id === pinned.courseId)?.cover} back={back} />}
            {!!sorted.length && <section className="disc-card disc-thread-list" aria-label="Threads">
              {sorted.map((item) => <ThreadRow item={item} key={item.id} state={state} back={back} myPosts={view === 'mine'} courseName={courses.find(({ id }) => id === item.courseId)?.title} />)}
            </section>}
            {!pinned && !sorted.length && <p className="disc-card disc-list-empty t-body c-secondary">{queryText ? 'No discussions match your search.' : view === 'following' ? 'Follow a discussion to see it here.' : 'No discussions here yet.'}</p>}
          </section>
          <DiscussionSidebar courses={courses} courseId={courseId} setCourse={(id) => updateParam('course', id)} state={state} topics={topics} />
        </div>
      </div>
      {start && <StartDiscussion courses={courses} initialCourse={enrolled.has(courseId) ? courseId : courses[0]?.id ?? ''} close={close}
        onPost={(id) => { setStart(false); navigate(discussionPath(id), { state: back }); toast('Discussion posted'); }} />}
    </PageFrame>
  );
}

