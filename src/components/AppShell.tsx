import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { notifications as seedNotifications, recommended, todayItems, continueLearning } from '../data/dashboard';
import { navigationLabel, notificationEnabled } from '../data/settings';
import { settingsOf, useProgressState } from '../lib/progressStore';
import { Sidebar } from './Sidebar';
import { Icon, Modal, useClickOutside } from './ui';
import './AppShell.css';

export type Crumb = { label: string; to?: string };

/** Top bar / Student: breadcrumb on the left, optional date on the right. */
export function TopBar({ crumbs, date, actions }: { crumbs: Crumb[]; date?: string; actions?: ReactNode }) {
  const { learning } = settingsOf(useProgressState());
  return (
    <header className="topbar">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <Fragment key={c.label}>
              {i > 0 && <Icon name="breadcrumbSep" />}
              {last ? (
                <span className="t-label c-primary nowrap" aria-current="page">
                  {navigationLabel(c.label, learning.language)}
                </span>
              ) : c.to ? (
                <Link to={c.to} className="t-body c-secondary nowrap breadcrumb__link">
                  {navigationLabel(c.label, learning.language)}
                </Link>
              ) : (
                <span className="t-body c-secondary nowrap">{navigationLabel(c.label, learning.language)}</span>
              )}
            </Fragment>
          );
        })}
      </nav>
      {date && <time className="t-body-sm c-tertiary nowrap">{date}</time>}
      {actions}
    </header>
  );
}

/** Main panel content: a fixed top bar and a scrolling content area. */
export function PageFrame({ topBar, children }: { topBar: ReactNode; children: ReactNode }) {
  return (
    <>
      {topBar}
      <div className="main-panel__scroll">{children}</div>
    </>
  );
}

/* ---------- Search palette ---------- */

type SearchEntry = { label: string; hint: string; to: string };

const searchIndex: SearchEntry[] = [
  { label: 'Ask AI', hint: 'Page', to: '/ask-ai' },
  { label: 'Dashboard', hint: 'Page', to: '/dashboard' },
  { label: 'Courses', hint: 'Page', to: '/courses' },
  { label: 'Course Catalog', hint: 'Page', to: '/catalog' },
  { label: 'Assignments', hint: 'Page', to: '/assignments' },
  { label: 'Calendar', hint: 'Page', to: '/calendar' },
  { label: 'Progress', hint: 'Page', to: '/progress' },
  { label: 'Certificates', hint: 'Page', to: '/certificates' },
  { label: 'Messages', hint: 'Page', to: '/messages' },
  { label: 'Discussions', hint: 'Page', to: '/discussions' },
  { label: 'Settings', hint: 'Page', to: '/settings' },
  { label: continueLearning.title, hint: 'My course', to: `/courses/${continueLearning.courseId}` },
  ...todayItems.map((t) => ({ label: t.title, hint: t.meta, to: t.href })),
  ...recommended.map((r) => ({ label: r.title, hint: `Catalog · ${r.category}`, to: `/catalog/${r.id}` })),
];

function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (s ? searchIndex.filter((e) => `${e.label} ${e.hint}`.toLowerCase().includes(s)) : searchIndex).slice(0, 8);
  }, [q]);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
    }
  }, [open]);

  const go = (e?: SearchEntry) => {
    if (!e) return;
    onClose();
    navigate(e.to);
  };

  return (
    <Modal open={open} onClose={onClose} width={560} className="palette">
      <div className="palette__input">
        <Icon name="search" />
        <input
          autoFocus
          className="t-body"
          placeholder="Search courses, assignments, pages…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === 'Enter') {
              go(results[active]);
            }
          }}
        />
        <kbd className="t-caption c-tertiary">Esc</kbd>
      </div>
      <ul className="palette__list" role="listbox">
        {results.length === 0 && <li className="palette__empty t-body c-tertiary">No results for “{q}”</li>}
        {results.map((r, i) => (
          <li key={r.label + r.to}>
            <button
              className={`palette__item ${i === active ? 'is-active' : ''}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(r)}
              role="option"
              aria-selected={i === active}
            >
              <span className="t-label c-primary truncate">{r.label}</span>
              <span className="t-caption c-tertiary truncate">{r.hint}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/* ---------- Notifications popover ---------- */

function NotificationsPopover({
  open,
  onClose,
  items,
  unread,
  onMarkAllRead,
}: {
  open: boolean;
  onClose: () => void;
  items: ReadonlyArray<(typeof seedNotifications)[number]>;
  unread: Set<string>;
  onMarkAllRead: () => void;
}) {
  const ref = useClickOutside<HTMLDivElement>(open, onClose);
  if (!open) return null;
  return (
    <div className="menu notif" ref={ref} role="dialog" aria-label="Notifications">
      <div className="notif__head">
        <span className="t-h5">Notifications</span>
        <button className="t-label-sm notif__mark" onClick={onMarkAllRead} disabled={unread.size === 0}>
          Mark all as read
        </button>
      </div>
      {items.map((n) => (
        <div key={n.id} className="notif__item">
          <span className={`notif__dot ${unread.has(n.id) ? 'is-unread' : ''}`} />
          <span className="notif__stack">
            <span className="t-label c-primary">{n.title}</span>
            <span className="t-caption c-tertiary">{n.meta}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Shell ---------- */

export function AppShell() {
  const settings = settingsOf(useProgressState());
  const visibleNotifications = seedNotifications.filter(({ type }) => notificationEnabled(settings, type, 'inApp'));
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('naluree.sidebar') === 'collapsed');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unread, setUnread] = useState(() => new Set<string>(seedNotifications.map((n) => n.id)));
  const location = useLocation();

  useEffect(() => { document.documentElement.lang = settings.learning.language; }, [settings.learning.language]);

  useEffect(() => {
    localStorage.setItem('naluree.sidebar', collapsed ? 'collapsed' : 'expanded');
  }, [collapsed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => setNotifOpen(false), [location.pathname]);

  return (
    <div className={`app ${collapsed ? 'app--collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((c) => !c)}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleNotifications={() => setNotifOpen((o) => !o)}
        unreadNotifications={visibleNotifications.filter(({ id }) => unread.has(id)).length}
      />
      <main className="main-panel">
        <Outlet />
      </main>
      <NotificationsPopover
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        items={visibleNotifications}
        unread={unread}
        onMarkAllRead={() => setUnread(new Set())}
      />
      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
