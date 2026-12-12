import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Icon, useToast } from '../../components/ui';
import { demoAccount } from '../../data/auth';
import { authActions, useAuthState } from '../../lib/authStore';
import { settingsOf, useProgressState } from '../../lib/progressStore';
import { AuthHeader, AuthLayout, AuthPrompt, Checkbox, Helper, TextField } from './AuthLayout';
import type { SignInHandoff } from './SignInPage';

const LENGTH = demoAccount.authenticatorCode.length;
const normalizeBackup = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function TwoStepPage() {
  const handoff = useLocation().state as SignInHandoff | null;
  if (!handoff) return <Navigate to="/sign-in" replace />;
  return <TwoStepForm handoff={handoff} />;
}

function TwoStepForm({ handoff }: { handoff: SignInHandoff }) {
  const navigate = useNavigate();
  const toast = useToast();
  const auth = useAuthState();
  const { profile } = settingsOf(useProgressState());
  const [digits, setDigits] = useState<string[]>(() => Array(LENGTH).fill(''));
  const [mode, setMode] = useState<'app' | 'backup'>('app');
  const [backup, setBackup] = useState('');
  const [trust, setTrust] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const hinted = useRef(false);

  useEffect(() => {
    if (hinted.current) return;
    hinted.current = true;
    toast(`Demo authenticator code: ${demoAccount.authenticatorCode}`);
    boxes.current[0]?.focus();
  }, [toast]);

  const focusBox = (index: number) => boxes.current[Math.max(0, Math.min(LENGTH - 1, index))]?.focus();

  const fill = (start: number, text: string) => {
    const incoming = text.replace(/\D/g, '').slice(0, LENGTH - start).split('');
    if (!incoming.length) return;
    setDigits((current) => current.map((d, i) => (i >= start && i < start + incoming.length ? incoming[i - start] : d)));
    setError(null);
    focusBox(start + incoming.length);
  };

  const onKey = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index]) {
      event.preventDefault();
      setDigits((current) => current.map((d, i) => (i === index - 1 ? '' : d)));
      focusBox(index - 1);
    } else if (event.key === 'ArrowLeft') focusBox(index - 1);
    else if (event.key === 'ArrowRight') focusBox(index + 1);
  };

  const onPaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    fill(index, event.clipboardData.getData('text'));
  };

  const complete = (backupCode?: string) => {
    authActions.signIn({ remember: handoff.remember, trustDevice: trust, backupCode });
    toast(trust ? `Welcome back, ${profile.displayName}. This device is trusted for 30 days.` : `Welcome back, ${profile.displayName}`);
    navigate(handoff.from ?? '/dashboard', { replace: true });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mode === 'backup') {
      const code = normalizeBackup(backup);
      const match = demoAccount.backupCodes.find((c) => normalizeBackup(c) === code);
      if (!code) return setError('Enter one of your backup codes');
      if (!match) return setError("That backup code isn't valid. Check for typos and try again.");
      if (auth.usedBackupCodes.includes(match)) return setError('That backup code was already used. Each code works once.');
      return complete(match);
    }
    const code = digits.join('');
    if (code.length < LENGTH) {
      setError(`Enter all ${LENGTH} digits`);
      return focusBox(digits.findIndex((d) => !d));
    }
    if (code !== demoAccount.authenticatorCode) {
      setError("That code didn't work. Check your app for the latest code.");
      setDigits(Array(LENGTH).fill(''));
      return focusBox(0);
    }
    complete();
  };

  const switchMode = () => {
    setError(null);
    if (mode === 'app') {
      setMode('backup');
      toast(`Demo backup codes: ${demoAccount.backupCodes.filter((c) => !auth.usedBackupCodes.includes(c)).join(', ') || 'all used'}`);
    } else setMode('app');
  };

  return (
    <AuthLayout>
      <form className="auth-stack" onSubmit={submit} noValidate>
        <Link to="/sign-in" className="auth-back t-label-sm">
          <Icon name="authArrowLeft" />
          Back to sign in
        </Link>
        {mode === 'app' ? (
          <>
            <AuthHeader title={`Enter your ${LENGTH}-digit code`}>
              Open your authenticator app and enter the code for {handoff.email}.
            </AuthHeader>
            <div>
              <div className="otp" role="group" aria-label="Verification code">
                {digits.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      boxes.current[i] = el;
                    }}
                    className={`otp__digit t-h4${error ? ' otp__digit--error' : ''}`}
                    inputMode="numeric"
                    autoComplete={i === 0 ? 'one-time-code' : 'off'}
                    maxLength={LENGTH}
                    aria-label={`Digit ${i + 1} of ${LENGTH}`}
                    aria-invalid={error ? true : undefined}
                    value={digit}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) => {
                      const value = e.currentTarget.value.replace(/\D/g, '');
                      if (!value) {
                        setDigits((current) => current.map((d, j) => (j === i ? '' : d)));
                        return;
                      }
                      fill(i, value.length > 1 && digit ? value.replace(digit, '') || value : value);
                    }}
                    onKeyDown={(e) => onKey(i, e)}
                    onPaste={(e) => onPaste(i, e)}
                  />
                ))}
              </div>
              {error && <Helper id="otp-error" tone="error">{error}</Helper>}
            </div>
          </>
        ) : (
          <>
            <AuthHeader title="Use a backup code">
              Enter one of the backup codes you saved when you turned on two-step verification. Each code works once.
            </AuthHeader>
            <TextField
              label="Backup code"
              autoComplete="one-time-code"
              autoFocus
              placeholder="XXXX-XXXX"
              value={backup}
              error={error}
              onChange={(e) => {
                setBackup(e.currentTarget.value);
                setError(null);
              }}
            />
          </>
        )}
        <Checkbox checked={trust} onChange={setTrust}>Trust this device for 30 days</Checkbox>
        <button type="submit" className="btn btn--primary auth-wide t-button">Verify and sign in</button>
        <AuthPrompt text={mode === 'app' ? 'Lost your phone?' : 'Have your phone?'}>
          <button type="button" className="auth-link t-label-sm" onClick={switchMode}>
            {mode === 'app' ? 'Use a backup code' : 'Use your authenticator app'}
          </button>
        </AuthPrompt>
      </form>
    </AuthLayout>
  );
}
