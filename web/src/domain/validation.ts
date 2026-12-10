// Validation rules from data-model.md.
import { JournalError } from './errors';
import { isFuture, isValidDay } from './dates';
import { activeOptions, type AnswerValue, type Field, type FieldType } from './types';

export const LIMITS = {
  fieldLabel: 200,
  optionLabel: 100,
  hint: 200,
  freeText: 10000,
  minOptions: 2,
} as const;

/** field.label: required, trimmed, 1–200 chars. Returns the trimmed label. */
export function validateFieldLabel(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) throw new JournalError('EMPTY_LABEL');
  if (trimmed.length > LIMITS.fieldLabel) throw new JournalError('LABEL_TOO_LONG');
  return trimmed;
}

/** field_option.label: required, 1–100 chars. */
export function validateOptionLabel(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) throw new JournalError('EMPTY_LABEL', 'Options need a name.');
  if (trimmed.length > LIMITS.optionLabel)
    throw new JournalError('LABEL_TOO_LONG', 'Option names can be at most 100 characters.');
  return trimmed;
}

/** field.hint: optional, up to 200 chars. Empty becomes null. */
export function validateHint(hint: string | null | undefined): string | null {
  const trimmed = (hint ?? '').trim();
  if (!trimmed) return null;
  if (trimmed.length > LIMITS.hint) throw new JournalError('HINT_TOO_LONG');
  return trimmed;
}

/** Choice fields need at least 2 options. */
export function validateOptionCount(type: FieldType, count: number): void {
  if ((type === 'single_choice' || type === 'multi_choice') && count < LIMITS.minOptions) {
    throw new JournalError('TOO_FEW_OPTIONS');
  }
}

/** answer.day: a real date, not after the user's local today. */
export function validateDay(day: string, now: Date = new Date()): void {
  if (!isValidDay(day)) throw new JournalError('INVALID_VALUE', 'That is not a valid date.');
  if (isFuture(day, now)) throw new JournalError('FUTURE_DATE');
}

/** answer.value must match the field's current type and active options. */
export function validateAnswerValue(field: Field, value: AnswerValue): void {
  const optionIds = new Set(activeOptions(field).map((o) => o.id));
  switch (field.type) {
    case 'yes_no':
      if (typeof value !== 'boolean') throw new JournalError('INVALID_VALUE');
      return;
    case 'single_choice':
      if (typeof value !== 'string' || !optionIds.has(value))
        throw new JournalError('INVALID_VALUE');
      return;
    case 'multi_choice':
      if (!Array.isArray(value) || !value.every((v) => optionIds.has(v)))
        throw new JournalError('INVALID_VALUE');
      if (new Set(value).size !== value.length) throw new JournalError('INVALID_VALUE');
      return;
    case 'free_text':
      if (typeof value !== 'string') throw new JournalError('INVALID_VALUE');
      if (value.length > LIMITS.freeText)
        throw new JournalError('INVALID_VALUE', 'Text can be at most 10,000 characters.');
      return;
  }
}

/** Labels used by more than one active field (lower-cased). */
export function duplicateLabels(fields: Field[]): Set<string> {
  const seen = new Map<string, number>();
  for (const f of fields) {
    if (f.archivedAt) continue;
    const key = f.label.trim().toLowerCase();
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  return new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
}
