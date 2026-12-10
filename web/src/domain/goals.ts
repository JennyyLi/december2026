// Goal summary (FR-011, data-model.md "Goal summary").
import type { DayField, GoalSummary } from './types';

/**
 * done = yes/no fields shown on the day answered "yes"; total = yes/no fields shown on the day.
 * A field counts as yes/no on a day if it is yes/no now, or if its answer that day was recorded
 * as yes/no (shown read-only after a type change). Untouched counts as not done.
 */
export function goalSummary(fields: DayField[]): GoalSummary | null {
  const shown = fields.filter((f) =>
    f.readOnly ? f.answer?.valueType === 'yes_no' : f.field.type === 'yes_no',
  );
  const total = shown.length;
  if (total === 0) return null;
  const done = shown.filter(
    (f) => f.answer?.valueType === 'yes_no' && f.answer.value === true,
  ).length;
  return { done, total, complete: done === total };
}
