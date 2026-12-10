// Autosave with offline hold and retry (FR-006, research §5).
import { JournalError } from '../domain/errors';
import type { AnswerValue } from '../domain/types';

export type SaveStatus = 'saved' | 'saving' | 'not_saved_yet';

export interface PendingSave {
  day: string;
  fieldId: string;
  value: AnswerValue | null;
}

export type SaveFn = (save: PendingSave) => Promise<void>;

interface Entry extends PendingSave {
  status: 'waiting' | 'saving' | 'failed';
  timer?: ReturnType<typeof setTimeout>;
  /** Bumped on every change so a slow save does not mark a newer value as saved. */
  version: number;
}

export interface SaveQueueOptions {
  textDelayMs?: number;
  retryDelaysMs?: number[];
  /** Called when a save fails because the session expired; saves pause until resume(). */
  onSessionExpired?: () => void;
  /** Keeps unsaved answers across a reload or a sign-in in another tab. */
  persist?: PendingStore;
}

export interface PendingStore {
  load(): PendingSave[];
  save(pending: PendingSave[]): void;
}

/** Stores unsaved answers in localStorage for one user. */
export function localPendingStore(userKey: string, storage: Storage = localStorage): PendingStore {
  const key = 'journal-pending';
  return {
    load() {
      try {
        const raw = JSON.parse(storage.getItem(key) ?? 'null') as {
          user: string;
          pending: PendingSave[];
        } | null;
        return raw && raw.user === userKey ? raw.pending : [];
      } catch {
        return [];
      }
    },
    save(pending) {
      if (pending.length === 0) storage.removeItem(key);
      else storage.setItem(key, JSON.stringify({ user: userKey, pending }));
    },
  };
}

const key = (day: string, fieldId: string) => `${day}|${fieldId}`;

export class SaveQueue {
  private entries = new Map<string, Entry>();
  /** Keys with a save in flight: one save per answer at a time, so they land in order. */
  private inflight = new Set<string>();
  private listeners = new Set<() => void>();
  private paused = false;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private attempt = 0;
  private version = 0;
  private readonly textDelayMs: number;
  private readonly retryDelaysMs: number[];

  constructor(
    private readonly save: SaveFn,
    private readonly options: SaveQueueOptions = {},
  ) {
    this.textDelayMs = options.textDelayMs ?? 500;
    this.retryDelaysMs = options.retryDelaysMs ?? [1000, 2000, 5000, 10000, 30000];
    const restored = options.persist?.load() ?? [];
    for (const p of restored) {
      this.entries.set(key(p.day, p.fieldId), { ...p, status: 'failed', version: 1 });
    }
    if (restored.length) this.scheduleRetry(0);
  }

  /** Changes every time the queue changes (for React's useSyncExternalStore). */
  getVersion(): number {
    return this.version;
  }

  /** Queue a change. `debounce` is used for free text so typing does not save every key. */
  queue(change: PendingSave, opts: { debounce?: boolean } = {}): void {
    const k = key(change.day, change.fieldId);
    const prev = this.entries.get(k);
    if (prev?.timer) clearTimeout(prev.timer);
    const entry: Entry = {
      ...change,
      status: this.inflight.has(k) ? 'saving' : 'waiting',
      version: (prev?.version ?? 0) + 1,
    };
    this.entries.set(k, entry);
    if (opts.debounce) {
      entry.timer = setTimeout(() => void this.flushEntry(k), this.textDelayMs);
    } else {
      void this.flushEntry(k);
    }
    this.emit();
  }

  /** Latest unsaved value for a field, so the page can keep showing it. */
  pendingValue(day: string, fieldId: string): { value: AnswerValue | null } | undefined {
    const e = this.entries.get(key(day, fieldId));
    return e ? { value: e.value } : undefined;
  }

  status(day: string, fieldId: string): SaveStatus {
    const e = this.entries.get(key(day, fieldId));
    if (!e) return 'saved';
    return e.status === 'failed' ? 'not_saved_yet' : 'saving';
  }

  hasUnsaved(): boolean {
    return this.entries.size > 0;
  }

  hasFailures(): boolean {
    return [...this.entries.values()].some((e) => e.status === 'failed');
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Save everything now (e.g. when the page is being left, or the connection is back). */
  async flushAll(): Promise<void> {
    if (this.paused) return;
    await Promise.all([...this.entries.keys()].map((k) => this.flushEntry(k)));
  }

  /** Forget unsaved answers (explicit sign-out). */
  clear(): void {
    for (const e of this.entries.values()) if (e.timer) clearTimeout(e.timer);
    this.entries.clear();
    this.emit();
  }

  /** Resume after sign-in following a session expiry. */
  resume(): void {
    this.paused = false;
    this.attempt = 0;
    void this.flushAll();
  }

  /** Called when the browser says it is online again. */
  online(): void {
    this.attempt = 0;
    void this.flushAll();
  }

  dispose(): void {
    for (const e of this.entries.values()) if (e.timer) clearTimeout(e.timer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.listeners.clear();
  }

  private async flushEntry(k: string): Promise<void> {
    const entry = this.entries.get(k);
    if (!entry || this.inflight.has(k) || this.paused) return;
    if (entry.timer) {
      clearTimeout(entry.timer);
      entry.timer = undefined;
    }
    entry.status = 'saving';
    const version = entry.version;
    this.inflight.add(k);
    this.emit();
    try {
      await this.save({ day: entry.day, fieldId: entry.fieldId, value: entry.value });
      this.inflight.delete(k);
      const current = this.entries.get(k);
      if (current && current.version === version) {
        this.entries.delete(k);
      } else if (current && !current.timer) {
        void this.flushEntry(k);
      }
      this.attempt = 0;
    } catch (error) {
      this.inflight.delete(k);
      const current = this.entries.get(k);
      if (current) current.status = 'failed';
      if (error instanceof JournalError && error.code === 'SESSION_EXPIRED') {
        if (!this.paused) {
          this.paused = true;
          this.options.onSessionExpired?.();
        }
      } else if (error instanceof JournalError && error.code !== 'NETWORK') {
        // A rejected answer (for example a removed field) will never save: drop it.
        this.entries.delete(k);
      } else {
        this.scheduleRetry();
      }
    }
    this.emit();
  }

  private scheduleRetry(delayMs?: number): void {
    if (this.retryTimer) return;
    const delay =
      delayMs ?? this.retryDelaysMs[Math.min(this.attempt, this.retryDelaysMs.length - 1)]!;
    this.attempt++;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = undefined;
      for (const e of this.entries.values()) if (e.status === 'failed') e.status = 'waiting';
      void this.flushAll();
    }, delay);
  }

  private emit(): void {
    this.version++;
    this.options.persist?.save(
      [...this.entries.values()].map(({ day, fieldId, value }) => ({ day, fieldId, value })),
    );
    for (const l of this.listeners) l();
  }
}
