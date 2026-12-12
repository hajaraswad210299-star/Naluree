import { catalogCategories } from './catalog';
import { libraryCourseCounts } from './onboarding';

/**
 * Demo account for the sign-in block. There is no backend: the password, authenticator
 * code and backup codes below are test values that only exist inside this prototype.
 */
export const demoAccount = {
  password: 'naluree-2026',
  /** What the authenticator app would show right now. */
  authenticatorCode: '482917',
  backupCodes: ['7Q2K-9XMB', 'H4TR-2WLP', 'M8ZD-5CNE'],
};

export const signInPolicy = {
  maxAttempts: 5,
  lockMinutes: 15,
  /** Seconds before "Resend link" unlocks on the verify-email screen. */
  resendSeconds: 42,
  /** How long the verification link stays valid. */
  linkHours: 24,
  passwordMinLength: 8,
};

/** Library size quoted on the sign-in visual panel. */
export const libraryStats = {
  courses: Object.values(libraryCourseCounts).reduce((sum, n) => sum + n, 0),
  categories: catalogCategories.length,
};

export const signInQuote = {
  text: '“I finished UX Research in five weeks, one short lesson a day. The certificate got me my first research interview.”',
  name: 'Nadia Rahman',
  initials: 'NR',
  detail: 'Student · UX Research Fundamentals',
};

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
export const passwordProblem = (value: string) =>
  value.length < signInPolicy.passwordMinLength
    ? `Use at least ${signInPolicy.passwordMinLength} characters`
    : /\d/.test(value)
      ? null
      : 'Add at least one number';
