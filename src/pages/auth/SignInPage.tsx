import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../../components/ui';
import { demoAccount, isEmail, signInPolicy } from '../../data/auth';
import { attemptsLeft, authActions, lockRemaining, useAuthState } from '../../lib/authStore';
import { settingsOf, useProgressState } from '../../lib/progressStore';
import { AuthHeader, AuthLayout, AuthPrompt, Checkbox, GoogleButton, LabeledDivider, TextField } from './AuthLayout';

export type SignInHandoff = { from?: string; remember: boolean; email: string };

const minutesLeft = (ms: number) => Math.max(1, Math.ceil(ms / 60_000));

export function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const auth = useAuthState();
  const { profile, security } = settingsOf(useProgressState());
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState(profile.email);
  const [password, setPassword] = useState(demoAccount.password);
  const [remember, setRemember] = useState(auth.remember);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const locked = lockRemaining(auth);
  // Re-render once a minute while locked so the countdown and the button follow the clock.
  useEffect(() => {
    if (!locked) return;
    const timer = window.setInterval(() => {
      authActions.clearExpiredLock();
      setTick((t) => t + 1);
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [locked]);

  const finish = (target = from ?? '/dashboard') => navigate(target, { replace: true });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    authActions.clearExpiredLock();
    if (lockRemaining(auth)) return;
    const emailProblem = !email.trim()
      ? 'Enter your email'
      : !isEmail(email)
        ? 'Enter a valid email, like name@example.com'
        : email.trim().toLowerCase() !== profile.email.toLowerCase()
          ? 'No Naluree account uses this email'
          : null;
    setEmailError(emailProblem);
    if (emailProblem) return setPasswordError(null);
    if (!password) return setPasswordError('Enter your password');
    if (password !== demoAccount.password) {
      authActions.failPassword();
      return setPasswordError('wrong');
    }
    setPasswordError(null);
    if (security.twoStep && !auth.trustedDevice) {
      const handoff: SignInHandoff = { from, remember, email: profile.email };
      return navigate('/sign-in/verify', { state: handoff });
    }
    authActions.signIn({ remember });
    toast(`Welcome back, ${profile.displayName}`);
    finish();
  };

  const forgot = () => {
    if (!isEmail(email)) return setEmailError('Enter your email first so we know where to send the link');
    setEmailError(null);
    toast(`Demo: a reset link would go to ${email.trim()}`);
  };

  const google = () => {
    authActions.signIn({ remember });
    toast(`Signed in with Google as ${profile.email}`);
    finish();
  };

  // The wrong-password message reads the live counter so it stays right after a lock ends.
  const passwordMessage = locked
    ? `Too many tries. Try again in ${minutesLeft(locked)} minute${minutesLeft(locked) === 1 ? '' : 's'}.`
    : passwordError === 'wrong'
      ? `Wrong password. ${attemptsLeft(auth)} ${attemptsLeft(auth) === 1 ? 'try' : 'tries'} left before a ${signInPolicy.lockMinutes}-minute lock.`
      : passwordError;

  return (
    <AuthLayout>
      <form className="auth-stack" onSubmit={submit} noValidate>
        <AuthHeader title="Welcome back">Sign in to pick up where you left off.</AuthHeader>
        <GoogleButton onClick={google} />
        <LabeledDivider label="or sign in with email" />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          error={emailError}
          onChange={(e) => {
            setEmail(e.currentTarget.value);
            setEmailError(null);
          }}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          reveal
          value={password}
          error={passwordMessage}
          onChange={(e) => {
            setPassword(e.currentTarget.value);
            if (passwordError !== 'wrong') setPasswordError(null);
          }}
        />
        <div className="auth-options">
          <Checkbox checked={remember} onChange={setRemember}>Keep me signed in for 30 days</Checkbox>
          <button type="button" className="auth-link t-label-sm" onClick={forgot}>Forgot password?</button>
        </div>
        <button type="submit" className="btn btn--primary auth-wide t-button" disabled={locked > 0}>
          Sign in
        </button>
        <AuthPrompt text="New to Naluree?">
          <Link className="auth-link t-label-sm" to="/sign-up">Create an account</Link>
        </AuthPrompt>
      </form>
    </AuthLayout>
  );
}
