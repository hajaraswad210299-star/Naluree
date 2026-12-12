import { useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, useToast } from '../../components/ui';
import type { CourseCategory } from '../../data/courses';
import { interestOptions, learnerRoles, listNames, onboardingQuotes, setupSteps, type LearnerRole } from '../../data/onboarding';
import { icons } from '../../lib/assets';
import { profilePhoto } from '../../lib/profilePhoto';
import { onboardingOf, progressActions, settingsOf, useProgressState } from '../../lib/progressStore';
import { AuthHeader, AuthLayout, Helper, TextField } from './AuthLayout';

const PHOTO_MIN = 400;

function SetupProgress({ step }: { step: number }) {
  return (
    <div className="setup-progress">
      <p className="t-label-sm setup-progress__label" id="setup-step">Setup step {step} of {setupSteps}</p>
      <div
        className="setup-progress__bar"
        role="progressbar"
        aria-labelledby="setup-step"
        aria-valuemin={1}
        aria-valuemax={setupSteps}
        aria-valuenow={step}
      >
        {Array.from({ length: setupSteps }, (_, i) => (
          <span key={i} className={i < step ? 'is-done' : undefined} />
        ))}
      </div>
    </div>
  );
}

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join('') || '?';

export function OnboardingProfilePage() {
  const navigate = useNavigate();
  const progress = useProgressState();
  const { profile } = settingsOf(progress);
  const onboarding = onboardingOf(progress);
  const [fullName, setFullName] = useState(profile.fullName);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [photo, setPhoto] = useState(profile.photo);
  const [role, setRole] = useState<LearnerRole>(onboarding.role);
  const [errors, setErrors] = useState<{ fullName?: string; displayName?: string; photo?: string }>({});
  const [photoPending, setPhotoPending] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = {
      fullName: fullName.trim() ? undefined : 'Enter your full name',
      displayName: displayName.trim() ? undefined : 'Enter the name others will see',
    };
    setErrors(next);
    if (next.fullName || next.displayName) return;
    progressActions.updateSettings((s) => ({
      ...s,
      profile: { ...s.profile, fullName: fullName.trim(), displayName: displayName.trim(), photo },
    }));
    progressActions.updateOnboarding({ role });
    navigate('/onboarding/interests');
  };

  return (
    <AuthLayout quote={onboardingQuotes.profile}>
      <form className="auth-stack" onSubmit={submit} noValidate>
        <SetupProgress step={1} />
        <AuthHeader title="Tell us about you">This is how you appear on certificates and in Discussions.</AuthHeader>
        <div className="onb-photo">
          {photo ? (
            <img className="onb-photo__avatar" src={photo} width={64} height={64} alt="Your profile photo" />
          ) : (
            <span className="onb-photo__avatar t-h5" aria-hidden>{initialsOf(fullName)}</span>
          )}
          <div className="onb-photo__stack">
            <input
              ref={picker}
              type="file"
              accept="image/jpeg,image/png"
              hidden
              onChange={async (event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (!file) return;
                setPhotoPending(true);
                try {
                  if (!['image/jpeg', 'image/png'].includes(file.type)) throw new Error('Choose a JPG or PNG image.');
                  setPhoto(await profilePhoto(file, PHOTO_MIN));
                  setErrors((e) => ({ ...e, photo: undefined }));
                } catch (error) {
                  setErrors((e) => ({ ...e, photo: error instanceof Error && !(error instanceof DOMException) ? error.message : 'Could not open the image.' }));
                } finally {
                  setPhotoPending(false);
                }
              }}
            />
            <div className="onb-photo__actions">
              <button type="button" className="btn onb-btn-sm t-button" disabled={photoPending} onClick={() => picker.current?.click()}>
                <Icon name="settingsPhotoUpload" />
                {photoPending ? 'Loading photo…' : photo ? 'Change photo' : 'Upload photo'}
              </button>
              {photo && (
                <button type="button" className="auth-link t-label-sm" onClick={() => setPhoto(undefined)}>Remove</button>
              )}
            </div>
            {errors.photo ? (
              <Helper id="photo-error" tone="error">{errors.photo}</Helper>
            ) : (
              <p className="t-caption c-tertiary">Optional · JPG or PNG, at least {PHOTO_MIN}×{PHOTO_MIN}</p>
            )}
          </div>
        </div>
        <div className="onb-names">
          <TextField
            label="Full name"
            autoComplete="name"
            value={fullName}
            error={errors.fullName}
            onChange={(e) => {
              setFullName(e.currentTarget.value);
              setErrors((x) => ({ ...x, fullName: undefined }));
            }}
          />
          <TextField
            label="Display name"
            autoComplete="nickname"
            value={displayName}
            error={errors.displayName}
            onChange={(e) => {
              setDisplayName(e.currentTarget.value);
              setErrors((x) => ({ ...x, displayName: undefined }));
            }}
          />
        </div>
        <fieldset className="onb-roles">
          <legend className="t-label c-primary">What best describes you?</legend>
          {learnerRoles.map((option) => (
            <label key={option.id} className={`onb-option${role === option.id ? ' is-selected' : ''}`}>
              <input type="radio" name="role" className="sr-only" checked={role === option.id} onChange={() => setRole(option.id)} />
              <span className="onb-option__mask" style={{ '--mask': `url("${icons[option.icon]}")` } as CSSProperties} aria-hidden />
              <span className="onb-option__stack">
                <span className="t-label c-primary">{option.title}</span>
                <span className="t-caption c-tertiary">{option.detail}</span>
              </span>
              <Icon name={role === option.id ? 'onbRadioOn' : 'onbRadioOff'} size={18} />
            </label>
          ))}
        </fieldset>
        <button type="submit" className="btn btn--primary auth-wide t-button">
          Continue
          <Icon name="arrowRightWhite" />
        </button>
      </form>
    </AuthLayout>
  );
}

export function OnboardingInterestsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const progress = useProgressState();
  const { profile } = settingsOf(progress);
  const [picked, setPicked] = useState<CourseCategory[]>(onboardingOf(progress).interests);

  const chosen = interestOptions.filter((option) => picked.includes(option.id));
  const matching = chosen.reduce((sum, option) => sum + option.courses, 0);

  const toggle = (id: CourseCategory) =>
    setPicked((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!chosen.length) return;
    progressActions.updateOnboarding({ interests: chosen.map((option) => option.id), completedAt: Date.now() });
    toast(`You're set up, ${profile.displayName}. We'll recommend ${listNames(chosen.map((o) => o.name))} courses first.`);
    navigate('/dashboard', { replace: true });
  };

  // Rows of two, like the kit.
  const rows = interestOptions.reduce<(typeof interestOptions)[]>((acc, option, i) => {
    if (i % 2 === 0) acc.push([option]);
    else acc[acc.length - 1]!.push(option);
    return acc;
  }, []);

  return (
    <AuthLayout quote={onboardingQuotes.interests}>
      <form className="auth-stack" onSubmit={submit} noValidate>
        <SetupProgress step={2} />
        <AuthHeader title="What do you want to learn?">Pick at least one. We use it to recommend courses.</AuthHeader>
        <fieldset className="onb-grid">
          <legend className="sr-only">Categories</legend>
          {rows.map((row, r) => (
            <div key={r} className="onb-grid__row">
              {row.map((option) => {
                const on = picked.includes(option.id);
                return (
                  <label key={option.id} className={`onb-option onb-option--card${on ? ' is-selected' : ''}`}>
                    <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(option.id)} />
                    <span className="onb-chip" style={{ background: option.chip }}>
                      <Icon name={option.icon} size={18} />
                    </span>
                    <span className="onb-option__stack">
                      <span className="t-label c-primary">{option.name}</span>
                      <span className="t-caption c-tertiary">{option.courses} courses</span>
                    </span>
                    <Icon name={on ? 'onbRadioOn' : 'onbRadioOff'} size={18} />
                  </label>
                );
              })}
            </div>
          ))}
        </fieldset>
        <p className="auth-tip t-body-sm c-secondary" aria-live="polite">
          <Icon name="onbBulb" size={14} />
          {chosen.length
            ? `${matching} courses match ${listNames(chosen.map((o) => o.name))}`
            : 'Pick at least one category to continue'}
        </p>
        <div className="onb-actions">
          <button
            type="button"
            className="btn t-button"
            onClick={() => {
              // Keep the picks so coming back here shows them again.
              if (chosen.length) progressActions.updateOnboarding({ interests: chosen.map((option) => option.id) });
              navigate('/onboarding/profile');
            }}
          >
            <Icon name="arrowLeftLine" />
            Back
          </button>
          <button type="submit" className="btn btn--primary t-button onb-actions__next" disabled={!chosen.length}>
            Continue
            <Icon name="arrowRightWhite" />
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}
