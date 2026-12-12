import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Dropdown, Icon, useToast } from '../../components/ui';
import {
  categories,
  type CourseCategory,
  type EnrolledCourse,
  type SavedCourse,
} from '../../data/courses';
import { enrolledCoursesOf, progressActions, savedCoursesOf, settingsOf, useProgressState, withProgress } from '../../lib/progressStore';
import { getCourseDetail } from '../../data/courseDetail';
import { findCatalogCourse } from '../../data/catalog';
import { ContinueLearningCard } from '../dashboard/ContinueLearningCard';
import { CourseCard, CourseRow, SavedCard } from './CourseCards';
import { WeeklyGoalCard } from './WeeklyGoalCard';
import '../dashboard/dashboard.css';
import './courses.css';

type Status = 'all' | 'in-progress' | 'completed' | 'saved';
type Sort = 'last-opened' | 'progress' | 'title';
type View = 'grid' | 'list';

const sortLabels: Record<Sort, string> = {
  'last-opened': 'Last opened',
  progress: 'Progress',
  title: 'Title A–Z',
};

const isStatus = (s: string | null): s is Status => s === 'all' || s === 'in-progress' || s === 'completed' || s === 'saved';

export function CoursesPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const progress = useProgressState();
  const enrolled = useMemo(() => {
    const courses = enrolledCoursesOf(progress);
    return courses.map((course) => withProgress(getCourseDetail(course.id, courses)!, progress).course);
  }, [progress]);
  const saved = savedCoursesOf(progress);
  const availableCategories = [...new Set([...categories, ...enrolled.map((course) => course.category), ...saved.map((course) => course.category)])];
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>(() => (localStorage.getItem('naluree.coursesView') as View) || 'grid');

  const status: Status = isStatus(params.get('status')) ? (params.get('status') as Status) : 'all';
  const category = (params.get('category') as CourseCategory | null) ?? null;
  const sort: Sort = (params.get('sort') as Sort) in sortLabels ? (params.get('sort') as Sort) : 'last-opened';

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const counts = {
    all: enrolled.length,
    inProgress: enrolled.filter((c) => c.progress < 100).length,
    completed: enrolled.filter((c) => c.progress >= 100).length,
    saved: saved.length,
  };

  const q = query.trim().toLowerCase();
  const matches = (text: string) => !q || text.toLowerCase().includes(q);

  const visibleCourses = useMemo(() => {
    const list = enrolled
      .filter((c) => (status === 'in-progress' ? c.progress < 100 : status === 'completed' ? c.progress >= 100 : true))
      .filter((c) => !category || c.category === category)
      .filter((c) => matches(`${c.title} ${c.instructor}`));
    return [...list].sort((a, b) =>
      sort === 'title'
        ? a.title.localeCompare(b.title)
        : sort === 'progress'
          ? b.progress - a.progress
          : // finished courses sink to the end; the rest follow recency
            Number(a.progress >= 100) - Number(b.progress >= 100) || b.lastOpened.getTime() - a.lastOpened.getTime(),
    );
  }, [enrolled, status, category, sort, q]);

  const visibleSaved = saved.filter((c) => (!category || c.category === category) && matches(c.title));

  const leave = (course: EnrolledCourse) => {
    progressActions.leaveCourse(course.id);
    toast(`Left ${course.title}`);
  };
  const enroll = (course: SavedCourse) => {
    const catalog = findCatalogCourse(course.id);
    if (catalog) {
      if (catalog.price) navigate(`/catalog/${course.id}/checkout`);
      else {
        const { fullName, email } = settingsOf(progress).profile;
        const order = progressActions.placeCatalogOrder(course.id, { kind: 'free', provider: 'Free' }, { name: fullName, email }, false);
        if (order) navigate(`/catalog/${course.id}/checkout/success?order=${encodeURIComponent(order.id)}`);
        else toast('Could not enroll. Open the course from My Courses.');
      }
      return;
    }
    progressActions.enrollSavedCourse(course.id);
    toast(`Enrolled in ${course.title}`);
  };
  const removeSaved = (course: SavedCourse) => {
    progressActions.removeSavedCourse(course.id);
    toast(`Removed ${course.title} from saved`);
  };

  const tabs: { key: Status; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: counts.all },
    { key: 'in-progress', label: 'In progress', count: counts.inProgress },
    { key: 'completed', label: 'Completed', count: counts.completed },
    { key: 'saved', label: 'Saved', count: counts.saved },
  ];

  const topBar = (
    <TopBar
      crumbs={[{ label: 'Learning' }, { label: 'Courses' }]}
      actions={
        <>
          <label className="search-field">
            <Icon name="searchInput" />
            <input
              className="t-body"
              type="search"
              placeholder="Search my courses"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <Link to="/catalog" className="btn-primary-sm">
            <Icon name="compass" />
            <span className="t-button">Browse catalog</span>
          </Link>
        </>
      }
    />
  );

  const emptyState = (message: string) => (
    <div className="courses-empty">
      <p className="t-label c-primary">{message}</p>
      <p className="t-body-sm c-secondary">Try another filter or search term.</p>
      <button
        className="btn btn--sm"
        onClick={() => {
          setQuery('');
          setParams(new URLSearchParams(), { replace: true });
        }}
      >
        <span className="t-label">Clear filters</span>
      </button>
    </div>
  );

  return (
    <PageFrame topBar={topBar}>
      <div className="courses-page">
        <div className="courses-page__hero">
          <ContinueLearningCard />
          <WeeklyGoalCard counts={{ enrolled: counts.all, inProgress: counts.inProgress, completed: counts.completed }} />
        </div>

        <div className="courses-toolbar">
          <div className="seg-tabs" role="tablist" aria-label="Course status">
            {tabs.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={status === t.key}
                className={`seg-tab t-label-sm ${status === t.key ? 'is-active' : ''}`}
                onClick={() => setParam('status', t.key === 'all' ? null : t.key)}
              >
                {t.label} · {t.count}
              </button>
            ))}
          </div>
          <div className="courses-toolbar__controls">
            <Dropdown
              align="right"
              label="Category"
              renderTrigger={(p) => (
                <button {...p} className="chip-btn">
                  <Icon name="filter" />
                  <span className="t-label">Category: {category ?? 'All'}</span>
                  <Icon name="chevronDown" />
                </button>
              )}
              items={[
                { label: 'All', checked: !category, onSelect: () => setParam('category', null) },
                ...availableCategories.map((c) => ({ label: c, checked: category === c, onSelect: () => setParam('category', c) })),
              ]}
            />
            <Dropdown
              align="right"
              label="Sort"
              renderTrigger={(p) => (
                <button {...p} className="chip-btn">
                  <Icon name="sort" />
                  <span className="t-label">Sort: {sortLabels[sort]}</span>
                  <Icon name="chevronDown" />
                </button>
              )}
              items={(Object.keys(sortLabels) as Sort[]).map((s) => ({
                label: sortLabels[s],
                checked: sort === s,
                onSelect: () => setParam('sort', s === 'last-opened' ? null : s),
              }))}
            />
            <div className="view-toggle" role="radiogroup" aria-label="View">
              {(['grid', 'list'] as View[]).map((v) => (
                <button
                  key={v}
                  role="radio"
                  aria-checked={view === v}
                  aria-label={v === 'grid' ? 'Grid view' : 'List view'}
                  title={v === 'grid' ? 'Grid view' : 'List view'}
                  className={`view-toggle__btn ${view === v ? 'is-active' : ''}`}
                  onClick={() => {
                    setView(v);
                    localStorage.setItem('naluree.coursesView', v);
                  }}
                >
                  <Icon name={v === 'grid' ? 'gridView' : 'listView'} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {status === 'saved' ? (
          visibleSaved.length ? (
            <div className="courses-grid">
              {visibleSaved.map((c) => (
                <SavedCard key={c.id} course={c} onEnroll={enroll} onRemove={removeSaved} />
              ))}
            </div>
          ) : (
            emptyState('No saved courses match')
          )
        ) : visibleCourses.length === 0 ? (
          emptyState('No courses match')
        ) : view === 'grid' ? (
          <div className="courses-grid">
            {visibleCourses.map((c) => (
              <CourseCard key={c.id} course={c} onLeave={leave} />
            ))}
          </div>
        ) : (
          <div className="courses-list">
            {visibleCourses.map((c) => (
              <CourseRow key={c.id} course={c} onLeave={leave} />
            ))}
          </div>
        )}

        {status !== 'saved' && visibleSaved.length > 0 && (
          <section className="saved-section" aria-labelledby="saved-title">
            <div className="saved-section__header">
              <div className="saved-section__title">
                <h2 id="saved-title" className="t-h5">
                  Saved for later
                </h2>
                <p className="t-caption c-tertiary">
                  {saved.length} {saved.length === 1 ? 'course' : 'courses'} you bookmarked from the catalog
                </p>
              </div>
              <button className="link-btn" onClick={() => setParam('status', 'saved')}>
                <span className="t-button">View all</span>
                <Icon name="arrowRightLine" />
              </button>
            </div>
            <div className="courses-grid">
              {visibleSaved.map((c) => (
                <SavedCard key={c.id} course={c} onEnroll={enroll} onRemove={removeSaved} />
              ))}
            </div>
          </section>
        )}
      </div>
    </PageFrame>
  );
}
