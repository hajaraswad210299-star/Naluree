import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../../components/ui';
import { currentUser } from '../../data/dashboard';
import { devices, type SettingsPreferences } from '../../data/settings';
import { progressActions } from '../../lib/progressStore';
import { SettingsCard, SettingsDialog, SettingsRow, useDialogClose } from './settingsUi';

type SecurityAction = 'email' | 'password' | 'twoStep' | 'all' | 'delete' | 'iphone' | 'ipad';

export function SecuritySettings({ settings }: { settings: SettingsPreferences }) {
  const [dialog, setDialog] = useState<SecurityAction>();
  const close = useDialogClose(setDialog);
  const { profile, security } = settings;
  const active = devices.filter(({ id }) => !security.signedOut.includes(id));

  return <>
    <SettingsCard title="Sign-in" detail="How you log in to Naluree">
      <SettingsRow title="Email" detail={profile.email}>
        <div className="settings-inline">
          <span className="settings-badge settings-badge--success t-label-sm">{profile.email === currentUser.email ? 'Verified' : 'Updated'}</span>
          <button className="btn t-button settings-btn-sm" onClick={() => setDialog('email')}>Change email</button>
        </div>
      </SettingsRow>
      <SettingsRow title="Password" detail={`Last changed ${new Date(security.passwordChangedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}>
        <button className="btn t-button settings-btn-sm" onClick={() => setDialog('password')}>Change password</button>
      </SettingsRow>
      <SettingsRow title="Two-step verification" detail={security.twoStep ? 'On · codes from your authenticator app' : 'Off'}>
        <button className="btn t-button settings-btn-sm" onClick={() => setDialog('twoStep')}>Manage</button>
      </SettingsRow>
    </SettingsCard>
    <SettingsCard title="Where you're signed in" detail="Sign out of any device you don't recognize">
      {active.map((device) => <SettingsRow key={device.id} title={device.name} detail={device.detail}>
        {device.id === 'current' ? <span className="settings-badge t-label-sm">This device</span> :
          <button className="btn t-button settings-btn-sm settings-link-btn" aria-label={`Sign out of ${device.name}`}
            onClick={() => setDialog(device.id === 'iphone' ? 'iphone' : 'ipad')}>Sign out</button>}
      </SettingsRow>)}
      {active.length > 1 && <div className="settings-card__actions">
        <button className="btn t-button settings-btn-sm" onClick={() => setDialog('all')}>Sign out of all other devices</button>
      </div>}
    </SettingsCard>
    <SettingsCard title="Delete account">
      <SettingsRow title="Delete your account and data" detail={<>Your progress, certificates and posts are removed for good. Download your data first in <Link to="/settings/privacy">Privacy</Link>.</>}>
        <button className="btn t-button settings-btn-sm settings-btn-danger" onClick={() => setDialog('delete')}>Delete account</button>
      </SettingsRow>
    </SettingsCard>
    {dialog && <SecurityDialog key={dialog} action={dialog} close={close} settings={settings} />}
  </>;
}

function SecurityDialog({ action, settings, close }: { action: SecurityAction; settings: SettingsPreferences; close: () => void }) {
  const { profile, security } = settings;
  const [value, setValue] = useState(action === 'email' ? profile.email : '');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const toast = useToast();
  const device = devices.find(({ id }) => id === action);
  const title = {
    email: 'Change email', password: 'Change password', twoStep: 'Two-step verification',
    all: 'Sign out of all other devices', delete: 'Delete account', iphone: 'Sign out of device', ipad: 'Sign out of device',
  }[action];
  const submitLabel = action === 'twoStep' ? security.twoStep ? 'Turn off' : 'Turn on' :
    action === 'delete' ? 'Delete account' : action === 'all' || device ? 'Sign out' : 'Save changes';
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (action === 'delete') {
      if (value !== 'DELETE') return;
      close();
      progressActions.removeDemoAccount();
      toast('Demo account data deleted');
      return;
    }
    if (action === 'password' && value !== confirm) {
      setError('The passwords do not match.');
      return;
    }
    progressActions.updateSettings((current) => {
      if (action === 'email') return { ...current, profile: { ...current.profile, email: value.trim().toLowerCase() } };
      if (action === 'password') return { ...current, security: { ...current.security, passwordChangedAt: Date.now() } };
      if (action === 'twoStep') return { ...current, security: { ...current.security, twoStep: !current.security.twoStep } };
      const targets = action === 'all' ? devices.filter(({ id }) => id !== 'current').map(({ id }) => id) : [action];
      return { ...current, security: { ...current.security, signedOut: [...new Set([...current.security.signedOut, ...targets])] } };
    });
    toast(action === 'email' ? 'Demo email updated' : action === 'password' ? 'Demo password change recorded' :
      action === 'twoStep' ? 'Verification preference updated' : 'Demo sessions signed out');
    close();
  };
  return <SettingsDialog title={title} close={close} footer={<>
    <button className="btn t-button" onClick={close}>Cancel</button>
    <button type="submit" form="settings-security-form" className={`btn t-button ${action === 'delete' ? 'settings-btn-danger' : 'btn--primary'}`}
      disabled={action === 'delete' && value !== 'DELETE'}>{submitLabel}</button>
  </>}>
    <form id="settings-security-form" className="settings-form" onSubmit={submit}>
      {action === 'email' && <>
        <p className="t-body c-secondary">This changes the email shown in this demo.</p>
        <label className="settings-field t-label">New email<input type="email" autoComplete="email" required maxLength={254} value={value} onChange={(event) => setValue(event.currentTarget.value)} /></label>
      </>}
      {action === 'password' && <>
        <p className="t-body c-secondary">Use a sample password to try this flow. Only the date of the change is saved.</p>
        <label className="settings-field t-label">New demo password<input type="password" autoComplete="new-password" minLength={8} required value={value} onChange={(event) => setValue(event.currentTarget.value)} /></label>
        <label className="settings-field t-label">Confirm demo password<input type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={(event) => setConfirm(event.currentTarget.value)} /></label>
      </>}
      {action === 'twoStep' && <p className="t-body c-secondary">{security.twoStep ? 'Turn off two-step verification for this demo account?' : 'Enable the two-step verification preference for this demo account?'}</p>}
      {(device || action === 'all') && <p className="t-body c-secondary">{device ? `Sign out of ${device.name} in this demo?` : 'This demo device will stay signed in.'}</p>}
      {action === 'delete' && <>
        <p className="t-body c-secondary">This permanently removes changes and attachments saved in this browser. Type DELETE to continue.</p>
        <label className="settings-field t-label">Confirmation<input autoComplete="off" required value={value} onChange={(event) => setValue(event.currentTarget.value)} /></label>
      </>}
      {error && <p className="t-body-sm c-error" role="alert">{error}</p>}
    </form>
  </SettingsDialog>;
}
