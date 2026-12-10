// Month calendar of past days with entry and goal marks (US3, US4).
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { addMonths, formatMonth, isFuture, monthOf, parseDay, today } from '../domain/dates';
import { errorMessage } from '../domain/errors';
import type { DayOverview } from '../domain/types';
import { useJournalContext } from '../data/JournalProvider';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function HistoryPage() {
  const { journal, revision } = useJournalContext();
  const todayStr = today();
  const [month, setMonth] = useState(monthOf(todayStr));
  const [days, setDays] = useState<DayOverview[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!journal) return;
    let active = true;
    setDays(null);
    journal
      .listDays(month)
      .then((d) => active && (setDays(d), setError(null)))
      .catch((e) => active && setError(errorMessage(e)));
    return () => {
      active = false;
    };
  }, [journal, month, revision]);

  const firstWeekday = (parseDay(`${month}-01`).getDay() + 6) % 7; // Monday = 0
  const atCurrentMonth = month >= monthOf(todayStr);

  return (
    <div className="narrow">
      <div className="day-header">
        <button
          className="icon-btn"
          type="button"
          aria-label="Previous month"
          onClick={() => setMonth(addMonths(month, -1))}
        >
          ←
        </button>
        <h1 style={{ textAlign: 'center' }}>{formatMonth(month)}</h1>
        <button
          className="icon-btn"
          type="button"
          aria-label="Next month"
          disabled={atCurrentMonth}
          onClick={() => setMonth(addMonths(month, 1))}
        >
          →
        </button>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!days && !error && <p role="status">Loading…</p>}
      {days && (
        <div className="calendar" aria-label={formatMonth(month)}>
          {WEEKDAYS.map((w) => (
            <div key={w} className="weekday">
              {w}
            </div>
          ))}
          {Array.from({ length: firstWeekday }, (_, i) => (
            <div key={`pad-${i}`} aria-hidden="true" />
          ))}
          {days.map((d) => {
            const n = Number(d.day.slice(8));
            const future = isFuture(d.day);
            const classes = [
              'cal-day',
              d.hasEntry && 'has-entry',
              d.complete && 'complete',
              d.day === todayStr && 'today',
              future && 'future',
            ]
              .filter(Boolean)
              .join(' ');
            const mark = d.complete ? 'All goals' : d.hasEntry ? 'Entry' : '';
            const label = `${parseDay(d.day).toLocaleDateString(undefined, {
              day: 'numeric',
              month: 'long',
            })}${mark ? `, ${d.complete ? 'all goals complete' : 'has an entry'}` : ''}`;
            if (future) {
              return (
                <span
                  key={d.day}
                  className={classes}
                  aria-label={`${label}, in the future`}
                  aria-disabled="true"
                >
                  {n}
                </span>
              );
            }
            return (
              <Link
                key={d.day}
                to={d.day === todayStr ? '/' : `/day/${d.day}`}
                className={classes}
                aria-label={label}
              >
                {n}
                {mark && <span className="cal-mark">{d.complete ? '✓ all goals' : '•'}</span>}
              </Link>
            );
          })}
        </div>
      )}
      <div className="legend">
        <span>
          <span className="swatch" style={{ background: 'var(--blush)' }} />
          Has an entry
        </span>
        <span>
          <span className="swatch" style={{ background: 'var(--sage)' }} />
          All goals complete
        </span>
      </div>
    </div>
  );
}
