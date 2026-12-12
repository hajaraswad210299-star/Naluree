import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { currentUser } from '../data/dashboard';
import { inboxConversations } from '../data/messages';
import { navigationLabel } from '../data/settings';
import type { IconName } from '../lib/assets';
import { enrolledCoursesOf, settingsOf, useProgressState } from '../lib/progressStore';
import { authActions } from '../lib/authStore';
import { Icon, useClickOutside } from './ui';
import './Sidebar.css';

type NavItem = {
  label: string;
  to: string;
  icon: IconName;
  activeIcon?: IconName;
  badge?: number;
};

type NavGroup = { label: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    label: 'Learning',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: 'dashboard', activeIcon: 'dashboardFill' },
      { label: 'Courses', to: '/courses', icon: 'bookOpen', activeIcon: 'bookOpenFill' },
      { label: 'Assignments', to: '/assignments', icon: 'fileList', badge: 3 },
      { label: 'Calendar', to: '/calendar', icon: 'calendar' },
    ],
  },
  {
    label: 'Progress',
    items: [
      { label: 'Progress', to: '/progress', icon: 'lineChart' },
      { label: 'Certificates', to: '/certificates', icon: 'award', activeIcon: 'certActive' },
    ],
  },
  {
    label: 'Community',
    items: [
      { label: 'Messages', to: '/messages', icon: 'message', activeIcon: 'msgActive' },
      { label: 'Discussions', to: '/discussions', icon: 'discuss', activeIcon: 'discActive' },
    ],
  },
  {
    label: 'Support',
    items: [
      { label: 'Settings', to: '/settings', icon: 'settings', activeIcon: 'settingsSidebarActive' },
      { label: 'Help center', to: '/help', icon: 'question' },
    ],
  },
];

function Badge({ count }: { count: number }) {
  return <span className="nav-badge t-label-sm">{count}</span>;
}

export function Sidebar({
  collapsed,
  onToggleCollapsed,
  onOpenSearch,
  onToggleNotifications,
  unreadNotifications,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenSearch: () => void;
  onToggleNotifications: () => void;
  unreadNotifications: number;
}) {
  const [closedGroups, setClosedGroups] = useState<Record<string, boolean>>({});
  const [accountOpen, setAccountOpen] = useState(false);
  const progress = useProgressState();
  const { profile, learning } = settingsOf(progress);
  const name = (label: string) => navigationLabel(label, learning.language);
  const enrolledIds = new Set(enrolledCoursesOf(progress).map(({ id }) => id));
  const unreadMessages = inboxConversations(enrolledIds, progress.messageOutbox, progress.readConversations).filter(({ unread }) => unread).length;
  const accountRef = useClickOutside<HTMLDivElement>(accountOpen, () => setAccountOpen(false));
  const navigate = useNavigate();
  const inCatalog = /^\/catalog(?:\/|$)/.test(useLocation().pathname);

  const toggleGroup = (label: string) => setClosedGroups((g) => ({ ...g, [label]: !g[label] }));

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`} aria-label="Main navigation">
      <div className="sidebar__top">
        <div className="sidebar__brand">
          <NavLink to="/dashboard" className="sidebar__logo" aria-label="Naluree home">
            <Icon name="logo" size={24} />
          </NavLink>
          <span className="t-label sidebar__brand-name">Naluree</span>
          <button
            className="icon-btn"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Icon name="sidebarFold" size={16} className={collapsed ? 'flip' : ''} />
          </button>
        </div>

        <NavLink to="/ask-ai" className={({ isActive }) => `nav-item nav-item--ask-ai ${isActive ? 'is-active' : ''}`} title={name('Ask AI')}>
          {({ isActive }) => <><Icon name={isActive ? 'askActive' : 'sparkling'} /><span className="nav-item__label">{name('Ask AI')}</span></>}
        </NavLink>
        <button className="nav-item" onClick={onOpenSearch} title="Search (Ctrl K)">
          <Icon name="search" />
          <span className="nav-item__label">{name('Search')}</span>
          <kbd className="nav-kbd t-caption">Ctrl K</kbd>
        </button>
        <button className="nav-item" onClick={onToggleNotifications} title="Notifications" data-notifications-trigger>
          <Icon name="notification" />
          <span className="nav-item__label">{name('Notifications')}</span>
          {unreadNotifications > 0 && <Badge count={unreadNotifications} />}
        </button>

        {groups.map((group) => {
          const closed = closedGroups[group.label];
          return (
            <div className="nav-group" key={group.label}>
              <button
                className="nav-group__label"
                onClick={() => toggleGroup(group.label)}
                aria-expanded={!closed}
              >
                <span className="t-label-sm">{name(group.label)}</span>
                <Icon name="chevronDownSm" size={12} className={closed ? 'rot-90' : ''} />
              </button>
              {!closed &&
                group.items.map((item) => {
                  const badge = item.to === '/messages' ? unreadMessages : item.badge;
                  const catalogActive = item.to === '/courses' && inCatalog;
                  return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={name(item.label)}
                    className={({ isActive }) => `nav-item ${item.to === '/settings' ? 'nav-item--settings' : ''} ${catalogActive ? 'nav-item--catalog-active' : ''} ${isActive || catalogActive ? 'is-active' : ''}`}
                  >
                    {({ isActive }) => (
                      <>
                        <Icon name={(isActive || catalogActive) && item.activeIcon ? item.activeIcon : item.icon} />
                        <span className="nav-item__label">{name(item.label)}</span>
                        {badge ? <Badge count={badge} /> : null}
                      </>
                    )}
                  </NavLink>
                  );
                })}
            </div>
          );
        })}
      </div>

      <div className="account-wrap" ref={accountRef}>
        {accountOpen && (
          <div className="menu account-menu" role="menu">
            <button className="menu__item t-body" role="menuitem" onClick={() => { setAccountOpen(false); navigate('/settings'); }}>
              {name('Profile & settings')}
            </button>
            <button className="menu__item t-body" role="menuitem" onClick={() => { setAccountOpen(false); navigate('/settings/billing'); }}>
              {name('Billing')}
            </button>
            <button className="menu__item t-body" role="menuitem" onClick={() => { setAccountOpen(false); navigate('/help'); }}>
              {name('Help center')}
            </button>
            <div className="menu__sep" />
            <button
              className="menu__item t-body menu__item--danger"
              role="menuitem"
              onClick={() => {
                setAccountOpen(false);
                authActions.signOut();
                navigate('/sign-in', { replace: true });
              }}
            >
              {name('Sign out')}
            </button>
          </div>
        )}
        <button
          className="account"
          onClick={() => setAccountOpen((o) => !o)}
          aria-haspopup="menu"
          aria-expanded={accountOpen}
          title={profile.fullName}
        >
          <img className="account__avatar" src={profile.photo ?? currentUser.avatar} width={32} height={32} alt="" />
          <span className="account__stack">
            <span className="t-label c-primary nowrap">{profile.fullName}</span>
            <span className="t-caption c-tertiary truncate">{profile.email}</span>
          </span>
          <Icon name="expandUpDown" />
        </button>
      </div>
    </aside>
  );
}
