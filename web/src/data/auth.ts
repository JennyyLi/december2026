// Sign-in functions (FR-017, FR-021; contracts/repository.md "Auth").
import type { AuthError, Session } from '@supabase/supabase-js';
import { JournalError } from '../domain/errors';
import { supabase } from './supabase';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

function redirectUrl(returnTo: string): string {
  return new URL(returnTo || '/', window.location.origin).toString();
}

/** Map Supabase auth errors, including rate limits, to JournalErrors. */
export function toAuthError(error: Pick<AuthError, 'message' | 'status'>): JournalError {
  if (error.status === 429 || /rate limit|security purposes/i.test(error.message)) {
    const seconds = /after (\d+) seconds?/i.exec(error.message)?.[1];
    return new JournalError(
      'RATE_LIMITED',
      seconds
        ? `Please wait ${seconds} seconds before asking for another link.`
        : 'Too many sign-in requests. Please wait a little and try again.',
      seconds ? Number(seconds) : undefined,
    );
  }
  if (/invalid.*email|email.*invalid/i.test(error.message))
    return new JournalError('INVALID_EMAIL');
  if (!error.status) return new JournalError('NETWORK');
  return new JournalError('UNKNOWN');
}

export async function signInWithGoogle(returnTo: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: redirectUrl(returnTo) },
  });
  if (error) throw toAuthError(error);
}

export async function sendSignInLink(email: string, returnTo: string): Promise<void> {
  if (!isValidEmail(email)) throw new JournalError('INVALID_EMAIL');
  if (!supabase) return;
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: redirectUrl(returnTo), shouldCreateUser: true },
  });
  if (error) throw toAuthError(error);
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function getSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function onAuthChange(callback: (session: Session | null) => void): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}
