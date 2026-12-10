// Download the whole journal, sign out, or delete the account (FR-019, FR-020).
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { errorMessage } from '../domain/errors';
import {
  backupReminderDue,
  deleteAccount,
  downloadBlob,
  exportFileName,
  exportJournal,
  markDownloaded,
} from '../data/account';
import { signOut } from '../data/auth';
import { useJournalContext } from '../data/JournalProvider';

export function AccountPage() {
  const { journal, email, preview, queue, resetPreview } = useJournalContext();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [reminder, setReminder] = useState(() => backupReminderDue());
  const dialog = useRef<HTMLDialogElement>(null);

  async function download() {
    if (!journal) return;
    setError(null);
    setBusy(true);
    try {
      const { csv, json } = await exportJournal(journal);
      downloadBlob(csv, exportFileName('csv'));
      downloadBlob(json, exportFileName('json'));
      markDownloaded();
      setReminder(false);
      setDownloaded(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setError(null);
    setBusy(true);
    try {
      if (preview) {
        resetPreview();
      } else {
        await deleteAccount();
      }
      queue?.clear();
      dialog.current?.close();
      navigate(preview ? '/' : '/signin?deleted=1', { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="narrow">
      <h1 style={{ fontSize: '1.9rem', marginBottom: '1rem' }}>Account</h1>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <section className="card" style={{ marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Signed in</h2>
        <p style={{ marginTop: 0 }}>{preview ? 'Preview mode (no account)' : email}</p>
        {!preview && (
          <button
            className="btn"
            type="button"
            onClick={() => {
              queue?.clear();
              void signOut();
            }}
          >
            Sign out
          </button>
        )}
      </section>

      <section className="card" style={{ marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Download my journal</h2>
        {reminder && (
          <p className="warning" role="status">
            It's been a while since you saved a copy. Download one now to keep your own backup.
          </p>
        )}
        <p style={{ marginTop: 0 }}>
          Get every day's answers as a spreadsheet file (CSV), plus a complete copy (JSON),
          including removed fields.
        </p>
        <button className="btn btn-primary" type="button" disabled={busy} onClick={download}>
          Download my journal
        </button>
        {downloaded && (
          <p role="status" className="muted">
            Downloaded.
          </p>
        )}
      </section>

      <section className="card">
        <h2 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Delete my account</h2>
        <p style={{ marginTop: 0 }}>
          Permanently delete your account and everything in your journal. This cannot be undone.
        </p>
        <button
          className="btn btn-danger"
          type="button"
          onClick={() => dialog.current?.showModal?.()}
        >
          Delete my account…
        </button>
      </section>

      <dialog ref={dialog} aria-labelledby="delete-title" onClose={() => setConfirmText('')}>
        <h2 id="delete-title" style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>
          Delete your account?
        </h2>
        <p>
          All your fields and every day's answers will be removed for good. Download a copy first if
          you want to keep it.
        </p>
        <div className="form-row">
          <label htmlFor="confirm-delete">Type DELETE to confirm</label>
          <input
            id="confirm-delete"
            className="text-input"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
          />
        </div>
        <div className="toolbar">
          <button
            className="btn btn-danger"
            type="button"
            disabled={confirmText !== 'DELETE' || busy}
            onClick={remove}
          >
            Delete everything
          </button>
          <button className="btn" type="button" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
        </div>
      </dialog>
    </div>
  );
}
