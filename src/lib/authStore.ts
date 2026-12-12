import { useSyncExternalStore } from 'react';
import { signInPolicy } from '../data/auth';

/**
 * Demo sign-in state, kept in localStorage under `naluree.auth`.
 * The demo starts signed in so every page opens directly; signing out from the sidebar
 * sends you through the sign-in block.
 */
const KEY = 'naluree.auth';
const SESSION_KEY = 'naluree.auth.session';

export type AuthState = {
  signedIn: boolean;
  /** "Keep me signed in": when false the sign-in lasts only for this browser session. */
  remember: boolean;
  /** "Trust this device": skip two-step verification on the next sign-in. */
  trustedDevice: boolean;
  failedAttempts: number;
  lockedUntil: number | null;
  usedBackupCodes: string[];
};

const seed: AuthState = { signedIn: true, remember: true, trustedDevice: false, failedAttempts: 0, lockedUntil: null, usedBackupCodes: [] };

function load(): AuthState {
  try {
    const stored = { ...seed, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } as AuthState;
    // A session-only sign-in ends when the browser session does.
    if (stored.signedIn && !stored.remember && !sessionStorage.getItem(SESSION_KEY)) stored.signedIn = false;
    return stored;
  } catch {
    return seed;
  }
}

let state = load();
const listeners = new Set<() => void>();

function update(fn: (s: AuthState) => AuthState) {
  state = fn(state);
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useAuthState = () => useSyncExternalStore(subscribe, () => state);

export const attemptsLeft = (s: AuthState) => Math.max(0, signInPolicy.maxAttempts - s.failedAttempts);
export const lockRemaining = (s: AuthState, now = Date.now()) => (s.lockedUntil && s.lockedUntil > now ? s.lockedUntil - now : 0);

export const authActions = {
  /** Password failed: counts toward the lock. */
  failPassword() {
    update((s) => {
      const failedAttempts = s.failedAttempts + 1;
      const locked = failedAttempts >= signInPolicy.maxAttempts;
      return {
        ...s,
        failedAttempts: locked ? 0 : failedAttempts,
        lockedUntil: locked ? Date.now() + signInPolicy.lockMinutes * 60_000 : s.lockedUntil,
      };
    });
  },
  /** Clears an expired lock so the attempt counter starts over. */
  clearExpiredLock() {
    if (state.lockedUntil && state.lockedUntil <= Date.now()) update((s) => ({ ...s, lockedUntil: null, failedAttempts: 0 }));
  },
  signIn(options: { remember?: boolean; trustDevice?: boolean; backupCode?: string } = {}) {
    if (options.remember === false) sessionStorage.setItem(SESSION_KEY, '1');
    update((s) => ({
      ...s,
      signedIn: true,
      remember: options.remember ?? s.remember,
      trustedDevice: options.trustDevice ?? s.trustedDevice,
      failedAttempts: 0,
      lockedUntil: null,
      usedBackupCodes: options.backupCode ? [...s.usedBackupCodes, options.backupCode] : s.usedBackupCodes,
    }));
  },
  signOut() {
    sessionStorage.removeItem(SESSION_KEY);
    update((s) => ({ ...s, signedIn: false }));
  },
};
