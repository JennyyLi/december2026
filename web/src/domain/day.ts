// Which fields appear on a day (data-model.md "Which fields appear on a day").
import { goalSummary } from './goals';
import type { Answer, Day, DayField, DayOverview, Field } from './types';

export function buildDay(day: string, fields: Field[], answers: Answer[]): Day {
  const byField = new Map(answers.filter((a) => a.day === day).map((a) => [a.fieldId, a]));
  const sorted = [...fields].sort((a, b) => a.position - b.position);
  const active = sorted.filter((f) => f.archivedAt === null);
  const archivedAnswered = sorted.filter((f) => f.archivedAt !== null && byField.has(f.id));
  const dayFields: DayField[] = [...active, ...archivedAnswered].map((field) => {
    const answer = byField.get(field.id) ?? null;
    return {
      field,
      answer,
      readOnly: field.archivedAt !== null || (answer !== null && answer.valueType !== field.type),
    };
  });
  return { day, fields: dayFields, summary: goalSummary(dayFields) };
}

export function buildMonthOverview(
  days: string[],
  fields: Field[],
  answers: Answer[],
): DayOverview[] {
  const answered = new Set(answers.map((a) => a.day));
  return days.map((day) => {
    if (!answered.has(day)) return { day, hasEntry: false, complete: false };
    const summary = buildDay(day, fields, answers).summary;
    return { day, hasEntry: true, complete: summary?.complete ?? false };
  });
}
