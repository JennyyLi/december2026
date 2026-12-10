// A day's journal page: today at "/", any past day at "/day/YYYY-MM-DD" (US1, US3, US4).
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { FieldCard } from '../components/FieldCard';
import { GoalSummary } from '../components/GoalSummary';
import { addDays, formatDayLong, isFuture, isValidDay, today } from '../domain/dates';
import { errorMessage, JournalError } from '../domain/errors';
import { goalSummary } from '../domain/goals';
import type { AnswerValue, Day } from '../domain/types';
import { signOut } from '../data/auth';
import { useJournalContext, useQueueVersion } from '../data/JournalProvider';

function useToday(): string {
  const [value, setValue] = useState(today());
  useEffect(() => {
    const update = () => setValue(today());
    const timer = setInterval(update, 60_000);
    window.addEventListener('focus', update);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', update);
    };
  }, []);
  return value;
}

export function DayPage() {
  const params = useParams();
  const todayStr = useToday();
  const day = params.date ?? todayStr;
  const isToday = day === todayStr;
  const navigate = useNavigate();
  const { journal, queue, sessionExpired, revision } = useJournalContext();
  useQueueVersion(queue);

  const [data, setData] = useState<Day | null>(null);
  /** Values changed on this page since the last load (saved or not). */
  const [local, setLocal] = useState<Record<string, AnswerValue | null>>({});
  const [error, setError] = useState<JournalError | null>(null);
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && !navigator.onLine);

  const invalid = !isValidDay(day);
  const future = !invalid && isFuture(day);

  const load = useCallback(async () => {
    if (!journal || invalid || future) return;
    try {
      const d = await journal.getDay(day);
      setData(d);
      setLocal({});
      setError(null);
    } catch (e) {
      setError(e instanceof JournalError ? e : new JournalError('UNKNOWN'));
    }
  }, [journal, day, invalid, future]);

  useEffect(() => {
    setData((d) => (d && d.day === day ? d : null));
    setLocal({});
    void load();
  }, [load, revision, day]);

  // Pick up changes made on another computer or tab when coming back to this one (FR-018).
  useEffect(() => {
    const onFocus = () => void load();
    const onVisible = () => document.visibilityState === 'visible' && void load();
    const goOffline = () => setOffline(true);
    const goOnline = () => {
      setOffline(false);
      void load();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, [load]);

  if (invalid || future) {
    return (
      <div className="narrow empty">
        <h1 style={{ marginBottom: '0.5rem' }}>
          {future ? "That day hasn't happened yet" : 'That is not a valid date'}
        </h1>
        <p>
          {future ? "You can't fill in days in the future." : 'Check the address and try again.'}
        </p>
        <Link className="btn btn-primary" to="/">
          Go to today
        </Link>
      </div>
    );
  }

  // What the user has entered on this page, saved or not, wins over the loaded answer.
  const override = (fieldId: string): { value: AnswerValue | null } | undefined =>
    queue?.pendingValue(day, fieldId) ??
    (fieldId in local ? { value: local[fieldId] ?? null } : undefined);

  const fields =
    data?.fields.map((item) => {
      const changed = override(item.field.id);
      if (!changed) return item;
      return {
        ...item,
        readOnly: item.field.archivedAt !== null,
        answer:
          changed.value === null
            ? null
            : {
                day,
                fieldId: item.field.id,
                valueType: item.field.type,
                value: changed.value,
                updatedAt: '',
              },
      };
    }) ?? [];

  const hasFailures = queue?.hasFailures() ?? false;

  return (
    <div className="narrow">
      <div className="day-header">
        <button
          className="icon-btn"
          type="button"
          aria-label="Previous day"
          onClick={() => navigate(`/day/${addDays(day, -1)}`)}
        >
          ←
        </button>
        <div style={{ flex: 1 }}>
          <h1>{isToday ? 'Today' : formatDayLong(day)}</h1>
          <div className="day-sub">
            {isToday ? formatDayLong(day) : <Link to="/">Back to today</Link>}
          </div>
        </div>
        <button
          className="icon-btn"
          type="button"
          aria-label="Next day"
          disabled={isToday || day >= todayStr}
          onClick={() => {
            const next = addDays(day, 1);
            navigate(next === todayStr ? '/' : `/day/${next}`);
          }}
        >
          →
        </button>
      </div>

      {sessionExpired && (
        <div className="banner" role="alert">
          <span>
            Your session has ended. Sign in again to save your answers. They are kept here.
          </span>
          <button
            className="btn btn-small btn-primary"
            type="button"
            onClick={() => void signOut()}
          >
            Sign in again
          </button>
        </div>
      )}
      {!sessionExpired && (offline || hasFailures) && (
        <div className="banner" role="status">
          <span>
            {offline
              ? "You're offline. We'll save your answers when you're back."
              : "Some answers aren't saved yet. We'll keep trying."}
          </span>
        </div>
      )}
      {error && !data && (
        <div className="banner" role="alert">
          <span>{errorMessage(error)}</span>
          <button className="btn btn-small" type="button" onClick={() => void load()}>
            Try again
          </button>
        </div>
      )}

      {data === null ? (
        !error && <p role="status">Loading…</p>
      ) : (
        <>
          <GoalSummary summary={goalSummary(fields)} />
          {fields.length === 0 ? (
            <div className="empty">
              <h2 style={{ marginBottom: '0.5rem' }}>Your journal has no fields yet</h2>
              <p>Add the goals and questions you want to fill in each day.</p>
              <Link className="btn btn-primary" to="/customise">
                Add your first field
              </Link>
            </div>
          ) : (
            <div className="cards">
              {fields.map((item) => (
                <FieldCard
                  key={item.field.id}
                  item={item}
                  value={item.answer?.value ?? null}
                  status={queue?.status(day, item.field.id) ?? 'saved'}
                  onChange={(value, opts) => {
                    setLocal((l) => ({ ...l, [item.field.id]: value }));
                    queue?.queue({ day, fieldId: item.field.id, value }, opts);
                  }}
                  onBlur={() => void queue?.flushAll()}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
