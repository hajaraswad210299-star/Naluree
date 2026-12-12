import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { DropdownField, Icon, useToast } from '../../components/ui';
import { timeZones, type ProfileSettings as Profile } from '../../data/settings';
import { icons, images } from '../../lib/assets';
import { progressActions } from '../../lib/progressStore';
import { profilePhoto } from '../../lib/profilePhoto';
import { SettingHelp, SettingsCard } from './settingsUi';

const bioLimit = 160;

export function ProfileSettings({ profile, courseCount, certificateCount }: { profile: Profile; courseCount: number; certificateCount: number }) {
  const [draft, setDraft] = useState(profile);
  const [photoPending, setPhotoPending] = useState(false);
  const [error, setError] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const field = <K extends keyof Profile,>(key: K, value: Profile[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.fullName.trim() || !draft.displayName.trim()) {
      setError('Enter both a full name and a display name.');
      return;
    }
    const next = { ...draft, fullName: draft.fullName.trim(), displayName: draft.displayName.trim(), email: profile.email };
    progressActions.updateSettings((settings) => ({ ...settings, profile: next }));
    setDraft(next);
    setError('');
    toast('Profile saved');
  };
  return <form className="settings-stack" onSubmit={save}>
    <section className="settings-profile">
      <div className="settings-profile__cover" style={{ backgroundImage: `url("${icons.settingsPattern}")` }} />
      <img className="settings-profile__avatar" src={draft.photo ?? images.settingsProfileAvatar} width={72} height={72} alt="Profile photo" />
      <div className="settings-profile__info">
        <div>
          <h2 className="t-h4">{profile.fullName}</h2>
          <p className="t-body-sm c-secondary">Student · Naluree Academy · {courseCount} {courseCount === 1 ? 'course' : 'courses'} · {certificateCount} {certificateCount === 1 ? 'certificate' : 'certificates'}</p>
        </div>
        <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (!file) return;
          setPhotoPending(true);
          setError('');
          try {
            field('photo', await profilePhoto(file));
          } catch (error) {
            setError(error instanceof DOMException ? 'Could not open the image.' : error instanceof Error ? error.message : 'Could not open the image.');
          } finally {
            setPhotoPending(false);
          }
        }} />
        <button className="btn t-button settings-btn-sm" type="button" disabled={photoPending} onClick={() => picker.current?.click()}>
          <Icon name="settingsPhotoUpload" />{photoPending ? 'Loading photo…' : 'Change photo'}
        </button>
      </div>
    </section>
    <SettingsCard title="Personal info" detail="Shown on your certificates and in Discussions">
      <div className="settings-profile__fields">
        <div className="settings-field">
          <label className="t-label" htmlFor="settings-full-name">Full name</label>
          <input id="settings-full-name" autoComplete="name" aria-describedby="settings-full-name-help" required maxLength={80} value={draft.fullName} onChange={(event) => field('fullName', event.currentTarget.value)} />
          <SettingHelp id="settings-full-name-help">Printed on your certificates</SettingHelp>
        </div>
        <div className="settings-field">
          <label className="t-label" htmlFor="settings-display-name">Display name</label>
          <input id="settings-display-name" autoComplete="nickname" aria-describedby="settings-display-name-help" required maxLength={40} value={draft.displayName} onChange={(event) => field('displayName', event.currentTarget.value)} />
          <SettingHelp id="settings-display-name-help">Shown in Discussions and Messages</SettingHelp>
        </div>
        <div className="settings-field">
          <label className="t-label" htmlFor="settings-profile-email">Email</label>
          <input id="settings-profile-email" type="email" aria-describedby="settings-profile-email-help" value={profile.email} readOnly />
          <SettingHelp id="settings-profile-email-help"><Link to="/settings/account">Change it in Account &amp; security</Link></SettingHelp>
        </div>
        <div className="settings-field">
          <label className="t-label" htmlFor="settings-timezone">Time zone</label>
          <DropdownField id="settings-timezone" label="Time zone" value={draft.timeZone} options={timeZones} onChange={(value) => field('timeZone', value)} />
        </div>
        <div className="settings-field settings-field--wide">
          <label className="t-label" htmlFor="settings-bio">Short bio</label>
          <textarea id="settings-bio" rows={3} maxLength={bioLimit} aria-describedby="settings-bio-help" value={draft.bio} onChange={(event) => field('bio', event.currentTarget.value)} />
          <SettingHelp id="settings-bio-help">{draft.bio.length} of {bioLimit} characters</SettingHelp>
        </div>
      </div>
      {error && <p className="settings-error t-body-sm c-error" role="alert">{error}</p>}
    </SettingsCard>
    <div className="settings-actions">
      <button className="btn t-button" type="button" disabled={photoPending} onClick={() => { setDraft(profile); setError(''); }}>Discard changes</button>
      <button className="btn btn--primary t-button" type="submit" disabled={photoPending}>Save changes</button>
    </div>
  </form>;
}
