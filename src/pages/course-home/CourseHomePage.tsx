import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon } from '../../components/ui';
import { getCourseDetail } from '../../data/courseDetail';
import { useEnrolledCourseProgress, useProgressState } from '../../lib/progressStore';
import { Curriculum } from './Curriculum';
import { ComingUpCard, ProgressCard, ResourcesCard } from './SideCards';
import { AnnouncementsPanel, DiscussionPanel, ResourcesPanel } from './TabPanels';
import './course-home.css';

const tabKeys = ['curriculum', 'announcements', 'resources', 'discussion'] as const;
type TabKey = (typeof tabKeys)[number];

export function CourseHomePage() {
  const { courseId = '' } = useParams();
  const detail = useEnrolledCourseProgress(courseId, getCourseDetail);
  // Keyed so the open sections and drafts reset when switching courses.
  return detail ? <CourseHome key={courseId} detail={detail} /> : <CourseNotFound />;
}

function CourseNotFound() {
  return (
    <PageFrame topBar={<TopBar crumbs={[{ label: 'Learning' }, { label: 'Courses', to: '/courses' }, { label: 'Not found' }]} />}>
      <div className="course-home">
        <div className="panel-empty panel-empty--page">
          <p className="t-h5 c-primary">Course not found</p>
          <p className="t-body-sm c-tertiary">You may have left this course, or the link is out of date.</p>
          <Link to="/courses" className="btn t-button">
            Back to my courses
          </Link>
        </div>
      </div>
    </PageFrame>
  );
}

function CourseHome({ detail }: { detail: NonNullable<ReturnType<typeof getCourseDetail>> }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab') as TabKey | null;
  const tab: TabKey = tabParam && tabKeys.includes(tabParam) ? tabParam : 'curriculum';
  const extraPosts = useProgressState().discussions.posts.filter((post) => post.courseId === detail.course.id).length;
  // Bumped by "Ask a question"; the discussion panel focuses its composer whenever it changes.
  const [focusRequest, setFocusRequest] = useState(0);

  const { course } = detail;
  const total = detail.sections.reduce((n, s) => n + s.lessons.length, 0);
  const done = Math.min(detail.completedLessons, total);
  const finished = course.progress >= 100;
  const nextLesson = Math.min(done + 1, total);

  const setTab = (key: TabKey) =>
    setParams(
      (p) => {
        if (key === 'curriculum') p.delete('tab');
        else p.set('tab', key);
        return p;
      },
      { replace: true },
    );

  const askQuestion = () => {
    setTab('discussion');
    setFocusRequest((n) => n + 1);
  };

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: 'curriculum', label: 'Curriculum' },
    { key: 'announcements', label: 'Announcements', count: detail.announcements.length },
    { key: 'resources', label: 'Resources', count: detail.resources.length },
    { key: 'discussion', label: 'Discussion', count: detail.discussionCount + extraPosts },
  ];

  return (
    <PageFrame
      topBar={
        <TopBar crumbs={[{ label: 'Learning' }, { label: 'Courses', to: '/courses' }, { label: course.title }]} />
      }
    >
      <div className="course-home">
        <section className="ch-hero" aria-labelledby="course-title">
          <div className="ch-hero__stack">
            <div className="ch-hero__badges">
              <span className="badge badge--info t-label-sm">{course.category}</span>
              <span className="badge t-label-sm">{detail.level}</span>
              <span className="badge badge--success t-label-sm">{finished ? 'Completed' : 'Enrolled'}</span>
            </div>
            <h1 id="course-title" className="t-h2 c-primary">
              {course.title}
            </h1>
            <div className="ch-hero__instructor">
              <span className="avatar-initials avatar-initials--cyan avatar-initials--32 t-label-sm">
                {detail.instructorInitials}
              </span>
              <span className="t-body-sm c-secondary">
                {course.instructor} · {course.lessons} lessons · {detail.duration}
              </span>
            </div>
            <div className="ch-hero__progress">
              <div className="bar bar--8" role="progressbar" aria-label="Course progress" aria-valuenow={course.progress} aria-valuemin={0} aria-valuemax={100}>
                <div className="bar__fill" style={{ width: `${course.progress}%` }} />
              </div>
              <p className="t-caption c-secondary">
                {course.progress}% · lesson {done} of {total} done · {detail.timeLeft}
              </p>
            </div>
            <div className="ch-hero__actions">
              {finished ? (
                <button className="btn btn--primary t-button" onClick={() => navigate(`/certificates/${course.id}`)}>
                  <Icon name="awardOnDark" />
                  View certificate
                </button>
              ) : (
                <button
                  className="btn btn--primary t-button"
                  onClick={() => navigate(`/courses/${course.id}/lessons/${nextLesson}`)}
                >
                  <Icon name="playCircleWhite" />
                  Resume lesson {nextLesson}
                </button>
              )}
              <button className="btn t-button" onClick={askQuestion}>
                <Icon name="discussDark" />
                Ask a question
              </button>
              {finished && <button className="btn t-button" onClick={() => navigate(`/courses/${course.id}/complete`)}>Completion summary</button>}
            </div>
          </div>
          <button
            className="ch-hero__cover"
            onClick={() => navigate(`/courses/${course.id}/lessons/${nextLesson}`)}
            aria-label={`Play lesson ${nextLesson}`}
          >
            <img src={course.cover} alt="" />
          </button>
        </section>

        <div className="ch-layout">
          <div className="ch-main">
            <div className="tabs" role="tablist" aria-label="Course sections">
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
              {tab === 'curriculum' && <Curriculum detail={detail} />}
              {tab === 'announcements' && <AnnouncementsPanel items={detail.announcements} />}
              {tab === 'resources' && <ResourcesPanel detail={detail} />}
              {tab === 'discussion' && (
                <DiscussionPanel
                  threads={detail.threads}
                  courseId={course.id}
                  focusRequest={focusRequest}
                  currentLesson={nextLesson}
                />
              )}
            </div>
          </div>
          <aside className="ch-side">
            <ProgressCard detail={detail} />
            <ComingUpCard detail={detail} />
            <ResourcesCard detail={detail} />
          </aside>
        </div>
      </div>
    </PageFrame>
  );
}
