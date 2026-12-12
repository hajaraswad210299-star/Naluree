import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { images } from '../../lib/assets';
import { Icon, useToast } from '../../components/ui';
import { libraryStats, signInQuote } from '../../data/auth';
import './auth.css';

/** Shared frame of the sign-in block: form panel on the left, photo panel on the right. */
export function AuthLayout({ children, quote = signInQuote.text }: { children: ReactNode; quote?: string }) {
  const toast = useToast();
  const footerLink = (label: string) => (
    <button type="button" className="auth-footer__link" onClick={() => toast(`${label} is not part of this demo yet`)}>
      {label}
    </button>
  );
  return (
    <div className="auth">
      <div className="auth__panel">
        <div className="auth__brand">
          <Icon name="logo" size={24} />
          <span className="t-label c-primary">Naluree</span>
        </div>
        <main className="auth__form">{children}</main>
        <footer className="auth-footer t-caption c-tertiary">
          <span>© 2026 Naluree Academy</span>
          {footerLink('Terms')}
          {footerLink('Privacy')}
          {footerLink('Help center')}
        </footer>
      </div>
      <aside className="auth-visual" aria-label="What learners say">
        <img src={images.authVisual} alt="" />
        <div className="auth-visual__pill">
          <Icon name="authBook" size={14} />
          <span className="t-label-sm c-primary">
            {libraryStats.courses} courses · {libraryStats.categories} categories
          </span>
        </div>
        <figure className="auth-quote">
          <blockquote className="t-h5">{quote}</blockquote>
          <figcaption className="auth-quote__author">
            <span className="auth-quote__avatar t-label-sm">{signInQuote.initials}</span>
            <span className="auth-quote__stack">
              <span className="t-label">{signInQuote.name}</span>
              <span className="t-caption">{signInQuote.detail}</span>
            </span>
          </figcaption>
        </figure>
      </aside>
    </div>
  );
}

export function AuthHeader({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="auth-header">
      <h1 className="t-h3 c-primary">{title}</h1>
      <p className="t-body c-secondary">{children}</p>
    </div>
  );
}

export function GoogleButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="btn auth-wide t-button" onClick={onClick}>
      <Icon name="authGoogle" />
      Continue with Google
    </button>
  );
}

export function LabeledDivider({ label }: { label: string }) {
  return (
    <div className="auth-divider" role="separator" aria-label={label}>
      <span />
      <span className="t-caption c-tertiary">{label}</span>
      <span />
    </div>
  );
}

export function Helper({ id, tone, children }: { id: string; tone: 'hint' | 'error'; children: ReactNode }) {
  return (
    <p id={id} className={`auth-helper t-caption auth-helper--${tone}`} role={tone === 'error' ? 'alert' : undefined}>
      <Icon name={tone === 'error' ? 'authError' : 'authInfo'} size={14} />
      {children}
    </p>
  );
}

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  label: string;
  error?: string | null;
  hint?: string;
  /** Adds the eye button that shows or hides the value. */
  reveal?: boolean;
};

export function TextField({ label, error, hint, reveal, type = 'text', ...input }: FieldProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const helperId = `${id}-helper`;
  const message = error ?? hint;
  return (
    <div className="auth-input">
      <label htmlFor={id} className="t-label c-primary">{label}</label>
      <div className={`auth-field${error ? ' auth-field--error' : ''}`}>
        <input
          id={id}
          className="t-body"
          type={reveal && shown ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? helperId : undefined}
          {...input}
        />
        {reveal && (
          <button
            type="button"
            className="auth-field__eye"
            aria-label={shown ? 'Hide password' : 'Show password'}
            aria-pressed={shown}
            onClick={() => setShown((s) => !s)}
          >
            <Icon name={shown ? 'authEyeOff' : 'authEye'} />
          </button>
        )}
      </div>
      {message && <Helper id={helperId} tone={error ? 'error' : 'hint'}>{message}</Helper>}
    </div>
  );
}

export function Checkbox({ checked, onChange, children, invalid }: { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode; invalid?: boolean }) {
  return (
    <label className={`auth-check${invalid ? ' auth-check--error' : ''}`}>
      <input type="checkbox" className="sr-only" checked={checked} aria-invalid={invalid || undefined} onChange={(e) => onChange(e.currentTarget.checked)} />
      <span className="auth-check__box" aria-hidden>
        {checked && <Icon name="authCheck" size={14} />}
      </span>
      <span className="t-body c-primary">{children}</span>
    </label>
  );
}

/** "New to Naluree? Create an account" style line. */
export function AuthPrompt({ text, children }: { text: string; children: ReactNode }) {
  return (
    <p className="auth-prompt">
      <span className="t-body-sm c-secondary">{text}</span>
      {children}
    </p>
  );
}
