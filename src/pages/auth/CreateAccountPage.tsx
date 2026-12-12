import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../../components/ui';
import { demoAccount, isEmail, passwordProblem, signInPolicy } from '../../data/auth';
import { authActions } from '../../lib/authStore';
import { settingsOf, useProgressState } from '../../lib/progressStore';
import { AuthHeader, AuthLayout, AuthPrompt, Checkbox, GoogleButton, Helper, LabeledDivider, TextField } from './AuthLayout';

/** What the verify-email step needs, and what "Change it" brings back here. */
export type SignUpDraft = { name: string; email: string; password: string; agreed: boolean };

type Errors = Partial<Record<'name' | 'email' | 'password' | 'agreed', string>>;

export function CreateAccountPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { profile } = settingsOf(useProgressState());
  const returning = (useLocation().state as { draft?: SignUpDraft } | null)?.draft;
  const [draft, setDraft] = useState<SignUpDraft>(
    returning ?? { name: profile.fullName, email: profile.email, password: demoAccount.password, agreed: true },
  );
  const [errors, setErrors] = useState<Errors>({});

  const set = <K extends keyof SignUpDraft>(key: K, value: SignUpDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {
      name: draft.name.trim() ? undefined : 'Enter your full name as it should appear on certificates',
      email: !draft.email.trim() ? 'Enter your email' : isEmail(draft.email) ? undefined : 'Enter a valid email, like name@example.com',
      password: passwordProblem(draft.password) ?? undefined,
      agreed: draft.agreed ? undefined : 'Agree to the Terms of Service and Privacy Policy to continue',
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    navigate('/sign-up/verify', { state: { draft: { ...draft, name: draft.name.trim(), email: draft.email.trim() } } });
  };

  const google = () => {
    authActions.signIn({ remember: true });
    toast(`Signed up with Google as ${profile.email}`);
    navigate('/onboarding/profile', { replace: true });
  };

  return (
    <AuthLayout>
      <form className="auth-stack" onSubmit={submit} noValidate>
        <AuthHeader title="Create your account">Start with a free course. No card needed.</AuthHeader>
        <GoogleButton onClick={google} />
        <LabeledDivider label="or sign up with email" />
        <TextField
          label="Full name"
          autoComplete="name"
          value={draft.name}
          error={errors.name}
          hint="Printed on your certificates"
          onChange={(e) => set('name', e.currentTarget.value)}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={draft.email}
          error={errors.email}
          onChange={(e) => set('email', e.currentTarget.value)}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          reveal
          value={draft.password}
          error={errors.password}
          hint={`At least ${signInPolicy.passwordMinLength} characters, with a number`}
          onChange={(e) => set('password', e.currentTarget.value)}
        />
        <div className="auth-input">
          <Checkbox checked={draft.agreed} invalid={!!errors.agreed} onChange={(v) => set('agreed', v)}>
            I agree to the Terms of Service and Privacy Policy
          </Checkbox>
          {errors.agreed && <Helper id="agree-error" tone="error">{errors.agreed}</Helper>}
        </div>
        <button type="submit" className="btn btn--primary auth-wide t-button">Create account</button>
        <AuthPrompt text="Already have an account?">
          <Link className="auth-link t-label-sm" to="/sign-in">Sign in</Link>
        </AuthPrompt>
      </form>
    </AuthLayout>
  );
}
