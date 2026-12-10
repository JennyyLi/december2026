// Download and delete the whole journal (FR-019, FR-020).
import { JournalError } from '../domain/errors';
import { toCsv, toJson } from '../domain/export';
import { today } from '../domain/dates';
import type { Journal } from './repository';
import { supabase } from './supabase';

export async function exportJournal(journal: Journal): Promise<{ csv: Blob; json: Blob }> {
  const { fields, answers } = await journal.exportData();
  return {
    csv: new Blob([toCsv(fields, answers)], { type: 'text/csv;charset=utf-8' }),
    json: new Blob([toJson(fields, answers)], { type: 'application/json' }),
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportFileName(ext: 'csv' | 'json'): string {
  return `journal-${today()}.${ext}`;
}

/** Permanently delete the signed-in account via the delete-account Edge Function. */
export async function deleteAccount(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) {
    const status = (error as { context?: { status?: number } }).context?.status;
    if (status === 401) throw new JournalError('SESSION_EXPIRED');
    if (!status) throw new JournalError('NETWORK');
    throw new JournalError('UNKNOWN', "We couldn't delete your account. Please try again.");
  }
  await supabase.auth.signOut({ scope: 'local' });
}

const REMINDER_KEY = 'journal-last-download';

export function markDownloaded(): void {
  localStorage.setItem(REMINDER_KEY, new Date().toISOString());
}

/** True when the user has not downloaded a copy in the last 30 days (research §3). */
export function backupReminderDue(nowMs: number = Date.now()): boolean {
  const last = localStorage.getItem(REMINDER_KEY);
  if (!last) return true;
  return nowMs - new Date(last).getTime() > 30 * 24 * 60 * 60 * 1000;
}
