// Sign in with Google or an emailed link; no passwords (FR-017, FR-021).
import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { JournalError, errorMessage } from '../domain/errors';
import { sendSignInLink, signInWithGoogle } from '../data/auth';
import { useJournalContext } from '../data/JournalProvider';

export function SignInPage() {
  const { status } = useJournalContext();
  const [params] = useSearchParams();
  const returnTo = safeReturnTo(params.get('returnTo'));
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (status === 'signedIn') return <Navigate to={returnTo} replace />;

  async function send(e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await sendSignInLink(email, returnTo);
      setSentTo(email.trim());
      setWait(60);
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof JournalError && err.retryAfter) setWait(err.retryAfter);
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError(null);
    try {
      await signInWithGoogle(returnTo);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <main className="signin">
      <h1>Daily Journal</h1>
      <p>Your own journal, set up the way you like it. Sign in to start or continue.</p>

      {params.get('deleted') && !sentTo && (
        <p className="warning" role="status">
          Your account has been deleted.
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {sentTo ? (
        <div role="status">
          <h2 style={{ fontSize: '1.3rem', margin: '1rem 0 0.5rem' }}>Check your inbox</h2>
          <p>
            We sent a sign-in link to <strong>{sentTo}</strong>. Open it on this computer to sign
            in.
          </p>
          <div className="toolbar">
            <button
              className="btn"
              type="button"
              disabled={wait > 0 || busy}
              onClick={() => send()}
            >
              {wait > 0 ? `Resend in ${wait}s` : 'Resend link'}
            </button>
            <button className="link-btn" type="button" onClick={() => setSentTo(null)}>
              Use a different email
            </button>
          </div>
        </div>
      ) : (
        <>
          <button className="btn btn-primary full" type="button" onClick={google}>
            Continue with Google
          </button>
          <div className="divider">or</div>
          <form onSubmit={send} noValidate>
            <div className="form-row">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                className="text-input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button className="btn full" type="submit" disabled={busy || wait > 0}>
              {wait > 0 ? `Try again in ${wait}s` : 'Email me a sign-in link'}
            </button>
          </form>
        </>
      )}

      <p className="legal">
        By continuing you agree to the{' '}
        <a href="/terms.html" target="_blank" rel="noreferrer">
          Terms
        </a>{' '}
        and{' '}
        <a href="/privacy.html" target="_blank" rel="noreferrer">
          Privacy Policy
        </a>
        . No passwords: we email you a link or use your Google account.
      </p>
    </main>
  );
}

/** Only allow returning to a path on this site. */
function safeReturnTo(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/';
  return value;
}
