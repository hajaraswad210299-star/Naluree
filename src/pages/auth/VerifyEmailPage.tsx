import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Icon, useToast } from '../../components/ui';
import { signInPolicy } from '../../data/auth';
import { authActions } from '../../lib/authStore';
import { progressActions } from '../../lib/progressStore';
import { AuthHeader, AuthLayout, AuthPrompt } from './AuthLayout';
import type { SignUpDraft } from './CreateAccountPage';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function VerifyEmailPage() {
  const draft = (useLocation().state as { draft?: SignUpDraft } | null)?.draft;
  if (!draft) return <Navigate to="/sign-up" replace />;
  return <VerifyEmail draft={draft} />;
}

function VerifyEmail({ draft }: { draft: SignUpDraft }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [wait, setWait] = useState(signInPolicy.resendSeconds);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  const resend = () => {
    toast(`New link sent to ${draft.email}`);
    setWait(signInPolicy.resendSeconds);
  };

  // No real inbox in the demo: opening the email app stands in for clicking the link.
  const verify = () => {
    progressActions.updateSettings((s) => ({
      ...s,
      profile: { ...s.profile, fullName: draft.name, displayName: draft.name.split(/\s+/)[0], email: draft.email },
    }));
    authActions.signIn({ remember: true });
    toast(`Demo: email verified. Welcome to Naluree, ${draft.name.split(/\s+/)[0]}!`);
    navigate('/onboarding/profile', { replace: true });
  };

  return (
    <AuthLayout>
      <div className="auth-stack">
        <div className="auth-chip">
          <Icon name="authMail" size={28} />
        </div>
        <AuthHeader title="Check your inbox">
          We sent a link to {draft.email}. Open it to verify your email and set up your first course.
        </AuthHeader>
        <button type="button" className="btn btn--primary auth-wide t-button" onClick={verify}>
          <Icon name="authMailButton" />
          Open email app
        </button>
        <button type="button" className="btn auth-wide t-button" disabled={wait > 0} onClick={resend} aria-live="polite">
          {wait > 0 ? `Resend link in ${clock(wait)}` : 'Resend link'}
        </button>
        <AuthPrompt text="Wrong email?">
          <button type="button" className="auth-link t-label-sm" onClick={() => navigate('/sign-up', { state: { draft } })}>
            Change it
          </button>
        </AuthPrompt>
        <p className="auth-tip t-body-sm c-secondary">
          <Icon name="authTip" size={14} />
          The link works for {signInPolicy.linkHours} hours. Check your spam folder if it isn't there in a minute.
        </p>
      </div>
    </AuthLayout>
  );
}
