// Holds the signed-in session, the journal repository and the save queue for the whole site.
import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { getSession, onAuthChange } from './auth';
import type { Backend } from './backend';
import { LocalBackend } from './localBackend';
import { Journal } from './repository';
import { localPendingStore, SaveQueue } from './saveQueue';
import { isPreviewMode, supabase } from './supabase';
import { SupabaseBackend } from './supabaseBackend';

export type AuthStatus = 'loading' | 'signedIn' | 'signedOut';

interface JournalContextValue {
  status: AuthStatus;
  email: string | null;
  preview: boolean;
  journal: Journal | null;
  queue: SaveQueue | null;
  sessionExpired: boolean;
  /** Bumped whenever journal data changes, so pages can refetch. */
  revision: number;
  bump: () => void;
  /** For preview mode: wipe the local journal. */
  resetPreview: () => void;
}

const JournalContext = createContext<JournalContextValue | null>(null);

interface ProviderProps {
  children: ReactNode;
  /** Tests inject a backend and skip sign-in. */
  backend?: Backend;
}

export function JournalProvider({ children, backend }: ProviderProps) {
  const injected = backend !== undefined;
  const preview = injected || isPreviewMode;
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AuthStatus>(preview ? 'signedIn' : 'loading');
  const [sessionExpired, setSessionExpired] = useState(false);
  const [revision, setRevision] = useState(0);
  const [previewEpoch, setPreviewEpoch] = useState(0);

  useEffect(() => {
    if (preview) return;
    let active = true;
    void getSession().then((s) => {
      if (!active) return;
      setSession(s);
      setStatus(s ? 'signedIn' : 'signedOut');
    });
    const unsubscribe = onAuthChange((s) => {
      setSession(s);
      setStatus(s ? 'signedIn' : 'signedOut');
      if (s) setSessionExpired(false);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [preview]);

  const userId = session?.user.id ?? null;

  const journal = useMemo(() => {
    if (injected) return new Journal(backend);
    if (preview) return new Journal(new LocalBackend());
    if (!userId || !supabase) return null;
    return new Journal(new SupabaseBackend(supabase));
    // previewEpoch recreates the preview journal after a reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [injected, backend, preview, userId, previewEpoch]);

  const queue = useMemo(() => {
    if (!journal) return null;
    const persist = injected ? undefined : localPendingStore(userId ?? 'preview');
    return new SaveQueue(
      async ({ day, fieldId, value }) => {
        const field = await journal.checkAnswer(day, fieldId, value);
        await journal.writeAnswer(day, field, value);
      },
      { onSessionExpired: () => setSessionExpired(true), persist },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journal]);

  useEffect(() => {
    if (!queue) return;
    const online = () => queue.online();
    window.addEventListener('online', online);
    return () => {
      window.removeEventListener('online', online);
      queue.dispose();
    };
  }, [queue]);

  // Resume saving after the user signs in again.
  useEffect(() => {
    if (!sessionExpired && queue) queue.resume();
  }, [sessionExpired, queue]);

  // Warn before closing the tab with unsaved answers (FR-006).
  useEffect(() => {
    if (!queue) return;
    const handler = (e: BeforeUnloadEvent) => {
      if (queue.hasUnsaved()) {
        void queue.flushAll();
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [queue]);

  const value: JournalContextValue = {
    status,
    email: preview ? null : (session?.user.email ?? null),
    preview,
    journal,
    queue,
    sessionExpired,
    revision,
    bump: () => setRevision((r) => r + 1),
    resetPreview: () => {
      new LocalBackend().clear();
      setPreviewEpoch((e) => e + 1);
      setRevision((r) => r + 1);
    },
  };

  return <JournalContext.Provider value={value}>{children}</JournalContext.Provider>;
}

export function useJournalContext(): JournalContextValue {
  const ctx = useContext(JournalContext);
  if (!ctx) throw new Error('useJournalContext must be used inside JournalProvider');
  return ctx;
}

/** The repository; only call inside signed-in pages. */
export function useJournal(): Journal {
  const { journal } = useJournalContext();
  if (!journal) throw new Error('No journal: not signed in');
  return journal;
}

/** Re-render when the save queue changes. */
export function useQueueVersion(queue: SaveQueue | null): number {
  return useSyncExternalStore(
    (cb) => (queue ? queue.subscribe(cb) : () => {}),
    () => (queue ? queue.getVersion() : 0),
  );
}
