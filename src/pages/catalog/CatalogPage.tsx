import { type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Dropdown, Icon } from '../../components/ui';
import { catalogCategories, catalogCourses, catalogLevels, categoryName, formatCatalogDuration, type CatalogCourse } from '../../data/catalog';
import type { CourseCategory } from '../../data/courses';
import type { IconName } from '../../lib/assets';
import { formatRupiahShort } from '../../lib/format';
import { enrolledCoursesOf, useProgressState } from '../../lib/progressStore';
import { CatalogCover, CatalogPageFrame, catalogPath, checkoutPath, useFreeEnrollment } from './catalogUi';

const pageSize = 9;
const levels = [['', 'Any'], ...catalogLevels.map((level) => [level, level])];
const prices = [['', 'Any'], ['free', 'Free'], ['paid', 'Paid']];
const durations = [['', 'Any'], ['short', 'Under 5 hours'], ['medium', '5 to 8 hours'], ['long', 'Over 8 hours']];
const ratings = [['any', 'Any'], ['4.5', '4.5+'], ['4.7', '4.7+'], ['4.8', '4.8+']];
const sorts = [['popular', 'Most popular'], ['rating', 'Highest rated'], ['lowest', 'Price low to high'], ['highest', 'Price high to low'], ['title', 'Title A–Z']];
const categoryIcons: Record<CourseCategory | '', IconName> = {
  '': 'gridView',
  Engineering: 'catalogIncludeProject',
  Data: 'lineChart',
  Design: 'statusEdit',
  Business: 'settingsBilling',
  Marketing: 'arrowUpSuccess',
  Languages: 'catalogDesignCover',
};

function CatalogFilter({ label, icon, value, options, change }: { label: string; icon: IconName; value: string; options: string[][]; change: (value: string) => void }) {
  const text = options.find(([key]) => key === value)?.[1];
  return <Dropdown label={label} items={options.map(([key, text]) => ({ label: text, checked: key === value, onSelect: () => change(key) }))}
    renderTrigger={(props) => <button {...props} aria-label={label + ': ' + text} type="button" className="chip-btn catalog-chip t-label">
      <Icon name={icon} />{label}: {text}<Icon name="catalogChevron" size={14} />
    </button>} />;
}

export function CatalogCard({ course, enrolled, free, ratingIcon = 'catalogStar' }: {
  course: CatalogCourse; enrolled: boolean; free: () => void; ratingIcon?: IconName;
}) {
  const url = catalogPath(course.id);
  let action: ReactNode;
  if (enrolled) action = <Link to={`/courses/${course.id}`} className="catalog-card__action catalog-card__action--enrolled t-label-sm" aria-label={`Open ${course.title}`}>
    <Icon name="catalogEnrolled" size={14} />Enrolled
  </Link>;
  else if (course.price === 0) action = <button type="button" onClick={free} className="catalog-card__action t-label-sm" aria-label={`Enroll free in ${course.title}`}>
    <Icon name="catalogAdd" size={14} />Enroll free
  </button>;
  else action = <Link to={checkoutPath(course.id)} className="catalog-card__action t-label-sm" aria-label={`Buy ${course.title} for ${formatRupiahShort(course.price)}`}>
    {formatRupiahShort(course.price)}
  </Link>;
  return <article className="catalog-card">
    <Link to={url} className="catalog-card__media" aria-label={`View ${course.title}`}>
      <CatalogCover course={course} />
      <span className="catalog-media-chip t-caption">{categoryName(course.category)}</span>
      <span className="catalog-media-chip catalog-media-chip--right t-caption"><Icon name={ratingIcon} size={12} />{course.rating.toFixed(1)}</span>
    </Link>
    <div className="catalog-card__footer">
      <div className="catalog-card__title">
        <Link className="t-label" to={url}>{course.title}</Link>
        <p className="t-caption c-tertiary">{course.level} · {course.lessonCount} lessons · {formatCatalogDuration(course.minutes)}</p>
      </div>
      {action}
    </div>
  </article>;
}

export function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const state = useProgressState();
  const enrolled = new Set(enrolledCoursesOf(state).map(({ id }) => id));
  const enrollFree = useFreeEnrollment();
  const query = params.get('q') ?? '';
  const search = query.trim().toLowerCase();
  const category = catalogCategories.find((value) => value === params.get('category')) ?? '';
  const selected = (key: string, choices: string[][], fallback = '') => choices.find(([value]) => value === params.get(key))?.[0] ?? fallback;
  const level = selected('level', levels);
  const price = selected('price', prices);
  const duration = selected('duration', durations);
  const rating = selected('rating', ratings, '4.5');
  const sort = selected('sort', sorts, 'popular');
  const set = (key: string, value: string, defaultValue = '') => {
    const next = new URLSearchParams(params);
    if (key !== 'page') next.delete('page');
    if (value === defaultValue) next.delete(key); else next.set(key, value);
    setParams(next, { replace: key === 'q' });
  };
  const matches = catalogCourses.filter((course) =>
    (!search || search.split(/\s+/).every((term) => `${course.title} ${course.instructor} ${categoryName(course.category)} ${course.description} ${course.outcomes.join(' ')}`.toLowerCase().includes(term))) &&
    (!category || course.category === category) && (!level || course.level === level) &&
    (!price || (price === 'paid' ? course.price > 0 : course.price === 0)) &&
    (!duration || (duration === 'short' ? course.minutes < 300 : duration === 'medium' ? course.minutes >= 300 && course.minutes <= 480 : course.minutes > 480)) &&
    (rating === 'any' || course.rating >= Number(rating)));
  if (sort !== 'popular') matches.sort((a, b) => sort === 'rating' ? b.rating - a.rating || b.reviewCount - a.reviewCount :
    sort === 'lowest' ? a.price - b.price : sort === 'highest' ? b.price - a.price : a.title.localeCompare(b.title));
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(pages, Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1));
  const offset = (page - 1) * pageSize;
  const range = matches.length ? `Showing ${offset + 1}–${Math.min(offset + pageSize, matches.length)} of ${matches.length} courses` : '0 courses found';

  return <CatalogPageFrame resetKey={`catalog-${page}`}>
    <header className="catalog-heading">
      <div><h1 className="t-h3">Course catalog</h1><p className="t-body-sm c-secondary">{catalogCourses.length} courses in {catalogCategories.length} categories, from beginner to advanced</p></div>
      <label className="search-field catalog-search">
        <Icon name="catalogSearch" />
        <input type="search" value={query} aria-label="Search courses, topics or instructors" placeholder="Search courses, topics or instructors"
          onChange={(event) => set('q', event.currentTarget.value)} onKeyDown={(event) => { if (event.key === 'Escape') set('q', ''); }} />
      </label>
    </header>
    <div className="catalog-categories" aria-label="Course categories" role="group">
      {[{ value: '' as const, label: 'All', count: catalogCourses.length }, ...catalogCategories.map((value) => ({
        value, label: categoryName(value), count: catalogCourses.filter((course) => course.category === value).length,
      }))].map(({ value, label, count }) => <button key={label} type="button" className="chip-btn catalog-chip t-label" aria-pressed={category === value}
        onClick={() => set('category', value)}><Icon name={categoryIcons[value]} />{label} · {count}</button>)}
    </div>
    <div className="catalog-toolbar">
      <div className="catalog-filters">
        <CatalogFilter label="Level" icon="settingsLearning" value={level} options={levels} change={(value) => set('level', value)} />
        <CatalogFilter label="Price" icon="catalogWallet" value={price} options={prices} change={(value) => set('price', value)} />
        <CatalogFilter label="Duration" icon="time" value={duration} options={durations} change={(value) => set('duration', value)} />
        <CatalogFilter label="Rating" icon="catalogMetaStar" value={rating} options={ratings} change={(value) => set('rating', value, '4.5')} />
      </div>
      <div className="catalog-sort"><p className="t-caption c-tertiary" aria-live="polite">{range}</p>
        <CatalogFilter label="Sort" icon="sort" value={sort} options={sorts} change={(value) => set('sort', value, 'popular')} /></div>
    </div>
    {matches.length ? <>
      <div className="catalog-grid">
        {matches.slice(offset, offset + pageSize).map((course) => <CatalogCard key={course.id} course={course}
          enrolled={enrolled.has(course.id)} free={() => enrollFree(course)} />)}
      </div>
      <nav className="catalog-pagination" aria-label="Catalog pages"><span className="t-caption c-tertiary">{range}</span>
        <div className="catalog-chips">
          <button className="btn t-button" type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => set('page', String(page - 1), '1')}><Icon name="catalogPrevious" /></button>
          <span className="t-label">{page} / {pages}</span>
          <button className="btn t-button" type="button" aria-label="Next page" disabled={page >= pages} onClick={() => set('page', String(page + 1), '1')}><Icon name="catalogNext" /></button>
        </div>
      </nav>
    </> : <div className="catalog-empty"><h2 className="t-h5">No courses match your filters</h2><p className="t-body-sm c-secondary">Try another search or clear the selected filters.</p>
      <button className="btn t-button" type="button" onClick={() => setParams({})}>Clear filters</button>
    </div>}
  </CatalogPageFrame>;
}
