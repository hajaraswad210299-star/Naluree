import { Link, useLocation } from 'react-router-dom';
import { PageFrame, TopBar, type Crumb } from '../components/AppShell';
import { Icon } from '../components/ui';

const titles: Record<string, string> = {
  'ask-ai': 'Ask AI',
  courses: 'Courses',
  assignments: 'Assignments',
  calendar: 'Calendar',
  progress: 'Progress',
  certificates: 'Certificates',
  messages: 'Messages',
  discussions: 'Discussions',
  settings: 'Settings',
  help: 'Help center',
  catalog: 'Course catalog',
  lessons: 'Lesson player',
  checkout: 'Checkout',
  billing: 'Billing',
};

const groupOf: Record<string, string> = {
  courses: 'Learning',
  assignments: 'Learning',
  calendar: 'Learning',
  catalog: 'Learning',
  progress: 'Progress',
  certificates: 'Progress',
  messages: 'Community',
  discussions: 'Community',
  settings: 'Support',
  help: 'Support',
};

const humanize = (slug: string) => slug.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** Screens that belong to the next blocks. Routing works end to end; content comes later. */
export function PlaceholderPage() {
  const { pathname } = useLocation();
  const parts = pathname.split('/').filter(Boolean);
  const section = parts[0] ?? '';
  const leaf = [...parts].reverse().find((p) => titles[p]) ?? section;
  const title = titles[leaf] ?? humanize(leaf);

  const crumbs: Crumb[] = [];
  if (groupOf[section]) crumbs.push({ label: groupOf[section] });
  crumbs.push({ label: titles[section] ?? humanize(section), to: `/${section}` });
  if (parts[1] && !titles[parts[1]]) crumbs.push({ label: humanize(parts[1]), to: `/${section}/${parts[1]}` });
  if (leaf !== section) crumbs.push({ label: parts[parts.length - 1] === leaf ? title : `${title} ${parts[parts.length - 1]}` });

  return (
    <PageFrame topBar={<TopBar crumbs={crumbs} />}>
      <div className="placeholder">
        <div className="placeholder__card">
          <div className="placeholder__icon">
            <Icon name="logo" size={24} />
          </div>
          <h1 className="t-h4">{crumbs[crumbs.length - 1].label}</h1>
          <p className="t-body c-secondary">
            This screen is part of the next block. Navigation works end to end — the page content will be built from the
            Figma kit next.
          </p>
          <Link to="/dashboard" className="btn btn--primary" style={{ marginTop: 12 }}>
            <span className="t-button">Back to dashboard</span>
          </Link>
        </div>
      </div>
    </PageFrame>
  );
}
