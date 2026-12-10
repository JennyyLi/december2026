import type { GoalSummary as Summary } from '../domain/types';

export function GoalSummary({ summary }: { summary: Summary | null }) {
  if (!summary) return null;
  const pct = Math.round((summary.done / summary.total) * 100);
  return (
    <div className="goal">
      <p className="goal-text" role="status" style={{ margin: '0 0 0.4rem' }}>
        {summary.complete
          ? `All ${summary.total} goals complete 🎉`
          : `${summary.done} of ${summary.total} goals complete`}
      </p>
      <div
        className="goal-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={summary.total}
        aria-valuenow={summary.done}
        aria-label="Goals complete"
      >
        <div className="goal-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
