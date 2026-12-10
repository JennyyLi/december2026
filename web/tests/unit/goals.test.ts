import { buildDay, buildMonthOverview } from '../../src/domain/day';
import type { Answer, Field, FieldType } from '../../src/domain/types';

const field = (
  id: string,
  type: FieldType,
  position: number,
  archivedAt: string | null = null,
): Field => ({
  id,
  label: id,
  type,
  hint: null,
  position,
  createdAt: '',
  archivedAt,
  options: [],
});
const yes = (fieldId: string, value: boolean, day = '2026-12-10'): Answer => ({
  day,
  fieldId,
  valueType: 'yes_no',
  value,
  updatedAt: '',
});

describe('goal summary (US4, FR-011)', () => {
  const fields = [
    field('a', 'yes_no', 1),
    field('b', 'yes_no', 2),
    field('c', 'yes_no', 3),
    field('d', 'yes_no', 4),
  ];

  it('counts 3 of 4 goals, with untouched as not done', () => {
    const day = buildDay('2026-12-10', fields, [yes('a', true), yes('b', true), yes('c', true)]);
    expect(day.summary).toEqual({ done: 3, total: 4, complete: false });
  });
  it('marks the day complete when every goal is yes', () => {
    const answers = ['a', 'b', 'c', 'd'].map((id) => yes(id, true));
    expect(buildDay('2026-12-10', fields, answers).summary?.complete).toBe(true);
  });
  it('shows no summary without yes/no fields', () => {
    expect(buildDay('2026-12-10', [field('t', 'free_text', 1)], []).summary).toBeNull();
  });
  it('counts a removed yes/no field only on days it was answered', () => {
    const withRemoved = [...fields, field('e', 'yes_no', 5, '2026-12-01')];
    expect(buildDay('2026-12-10', withRemoved, []).summary?.total).toBe(4);
    expect(buildDay('2026-12-10', withRemoved, [yes('e', true)]).summary).toEqual({
      done: 1,
      total: 5,
      complete: false,
    });
  });
  it('counts an answer recorded as yes/no after the field changed type', () => {
    const changed = [field('a', 'free_text', 1)];
    const day = buildDay('2026-12-10', changed, [yes('a', true)]);
    expect(day.fields[0]!.readOnly).toBe(true);
    expect(day.summary).toEqual({ done: 1, total: 1, complete: true });
  });
  it('marks entries and complete days in the month overview', () => {
    const answers = [
      yes('a', true, '2026-12-01'),
      ...['a', 'b', 'c', 'd'].map((id) => yes(id, true, '2026-12-02')),
    ];
    const overview = buildMonthOverview(
      ['2026-12-01', '2026-12-02', '2026-12-03'],
      fields,
      answers,
    );
    expect(overview).toEqual([
      { day: '2026-12-01', hasEntry: true, complete: false },
      { day: '2026-12-02', hasEntry: true, complete: true },
      { day: '2026-12-03', hasEntry: false, complete: false },
    ]);
  });
});

describe('which fields appear on a day', () => {
  it('shows active fields in order, then removed fields answered that day', () => {
    const fields = [
      field('b', 'free_text', 2),
      field('a', 'free_text', 1),
      field('x', 'free_text', 3, 'gone'),
    ];
    const text: Answer = {
      day: '2026-12-10',
      fieldId: 'x',
      valueType: 'free_text',
      value: 'hi',
      updatedAt: '',
    };
    expect(buildDay('2026-12-10', fields, []).fields.map((f) => f.field.id)).toEqual(['a', 'b']);
    const day = buildDay('2026-12-10', fields, [text]);
    expect(day.fields.map((f) => f.field.id)).toEqual(['a', 'b', 'x']);
    expect(day.fields[2]!.readOnly).toBe(true);
  });
});
