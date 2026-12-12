import { useEffect, useRef } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon } from '../../components/ui';
import type { IconName } from '../../lib/assets';
import { earnedCertificatesOf } from '../../lib/certificateRecords';
import { enrolledCoursesOf, progressActions, settingsOf, useProgressState } from '../../lib/progressStore';
import { BillingSettings } from './BillingSettings';
import { LearningSettings, NotificationSettings, PrivacySettings } from './PreferenceSettings';
import { ProfileSettings } from './ProfileSettings';
import { SecuritySettings } from './SecuritySettings';
import { SettingsCard } from './settingsUi';
import './settings.css';

const sections = [
  { id: 'profile', label: 'Profile', idLabel: 'Profil', icon: 'settingsProfile', active: 'settingsProfileActive' },
  { id: 'account', label: 'Account & security', idLabel: 'Akun & keamanan', icon: 'settingsSecurity', active: 'settingsSecurityActive' },
  { id: 'notifications', label: 'Notifications', idLabel: 'Notifikasi', icon: 'settingsNotifications', active: 'settingsNotificationsActive' },
  { id: 'learning', label: 'Learning', idLabel: 'Pembelajaran', icon: 'settingsLearning', active: 'settingsLearningActive' },
  { id: 'privacy', label: 'Privacy', idLabel: 'Privasi', icon: 'settingsPrivacy', active: 'settingsPrivacyActive' },
  { id: 'billing', label: 'Billing', idLabel: 'Pembayaran', icon: 'settingsBilling', active: 'settingsBillingActive' },
] as const satisfies ReadonlyArray<{ id: string; label: string; idLabel: string; icon: IconName; active: IconName }>;

export function SettingsPage() {
  const { section = 'profile' } = useParams();
  const progress = useProgressState();
  const settings = settingsOf(progress);
  const heading = useRef<HTMLDivElement>(null);
  const current = sections.find(({ id }) => id === section);
  const indonesian = settings.learning.language === 'id';
  const title = indonesian ? 'Pengaturan' : 'Settings';
  const labelOf = (item: (typeof sections)[number]) => indonesian ? item.idLabel : item.label;
  useEffect(() => {
    heading.current?.closest('.main-panel__scroll')?.scrollTo(0, 0);
  }, [section]);

  if (!current) return <Navigate to={['security', 'account-security'].includes(section) ? '/settings/account' : '/settings'} replace />;

  const content = {
    profile: <ProfileSettings profile={settings.profile} courseCount={enrolledCoursesOf(progress).length} certificateCount={earnedCertificatesOf(progress).length} />,
    account: <SecuritySettings settings={settings} />,
    notifications: <NotificationSettings />,
    learning: <LearningSettings />,
    privacy: <PrivacySettings />,
    billing: <BillingSettings />,
  };

  return <PageFrame topBar={<TopBar crumbs={[{ label: title, to: '/settings' }, { label: labelOf(current) }]} />}>
    <div className="settings-page" ref={heading}>
      <header className="settings-heading">
        <h1 className="t-h3">{title}</h1>
        <p className="t-body-sm c-secondary">{indonesian ? 'Kelola profil, notifikasi, dan privasi Anda' : 'Manage your profile, notifications and privacy'}</p>
      </header>
      {settings.security.deleted ? <SettingsCard title="Demo account deleted" detail="Your saved browser data has been cleared.">
        <div className="settings-card__actions">
          <button className="btn btn--primary t-button" onClick={() => progressActions.restoreDemoAccount()}>Start a fresh demo</button>
        </div>
      </SettingsCard> : <div className="settings-layout">
        <nav aria-label={title} className="settings-nav">
          {sections.map((item) => {
            const active = item.id === current.id;
            return <Link to={item.id === 'profile' ? '/settings' : `/settings/${item.id}`} key={item.id} aria-current={active ? 'page' : undefined}
              className="settings-nav__item t-label">
              <Icon name={active ? item.active : item.icon} />{labelOf(item)}
            </Link>;
          })}
        </nav>
        <div className="settings-stack" key={current.id}>{content[current.id]}</div>
      </div>}
    </div>
  </PageFrame>;
}
