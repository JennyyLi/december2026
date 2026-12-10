import { JournalError } from '../../src/domain/errors';
import type { Field } from '../../src/domain/types';
import {
  duplicateLabels,
  validateAnswerValue,
  validateDay,
  validateFieldLabel,
  validateHint,
  validateOptionCount,
} from '../../src/domain/validation';

const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as JournalError).code;
  }
  return null;
};

const choiceField: Field = {
  id: 'f',
  label: 'Mood',
  type: 'single_choice',
  hint: null,
  position: 1,
  createdAt: '',
  archivedAt: null,
  options: [
    { id: 'a', fieldId: 'f', label: 'Good', position: 1, archivedAt: null },
    { id: 'b', fieldId: 'f', label: 'Low', position: 2, archivedAt: '2026-01-01' },
  ],
};

describe('validation (data-model.md rules)', () => {
  it('requires a field name and trims it (FR-004)', () => {
    expect(code(() => validateFieldLabel('   '))).toBe('EMPTY_LABEL');
    expect(validateFieldLabel('  Slept 8 hours ')).toBe('Slept 8 hours');
    expect(code(() => validateFieldLabel('x'.repeat(201)))).toBe('LABEL_TOO_LONG');
  });
  it('turns an empty hint into none and limits its length', () => {
    expect(validateHint('  ')).toBeNull();
    expect(code(() => validateHint('x'.repeat(201)))).toBe('HINT_TOO_LONG');
  });
  it('needs at least two options for choice fields (FR-003)', () => {
    expect(code(() => validateOptionCount('multi_choice', 1))).toBe('TOO_FEW_OPTIONS');
    expect(code(() => validateOptionCount('free_text', 0))).toBeNull();
  });
  it('rejects future days (FR-007)', () => {
    expect(code(() => validateDay('2026-12-11', new Date(2026, 11, 10)))).toBe('FUTURE_DATE');
    expect(code(() => validateDay('2026-12-10', new Date(2026, 11, 10)))).toBeNull();
  });
  it('checks answers against the current type and active options', () => {
    expect(code(() => validateAnswerValue(choiceField, 'a'))).toBeNull();
    expect(code(() => validateAnswerValue(choiceField, 'b'))).toBe('INVALID_VALUE');
    expect(code(() => validateAnswerValue(choiceField, true))).toBe('INVALID_VALUE');
    const text = { ...choiceField, type: 'free_text' as const };
    expect(code(() => validateAnswerValue(text, 'x'.repeat(10001)))).toBe('INVALID_VALUE');
  });
  it('finds duplicate names among active fields', () => {
    const f = (id: string, label: string, archivedAt: string | null = null): Field => ({
      ...choiceField,
      id,
      label,
      archivedAt,
    });
    expect([...duplicateLabels([f('1', 'Mood'), f('2', 'mood '), f('3', 'Sleep')])]).toEqual([
      'mood',
    ]);
    expect(duplicateLabels([f('1', 'Mood'), f('2', 'Mood', 'x')]).size).toBe(0);
  });
});
