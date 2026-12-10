import { toCsv, toJson } from '../../src/domain/export';
import type { Answer, Field } from '../../src/domain/types';

const fields: Field[] = [
  {
    id: 's',
    label: 'Supplements',
    type: 'multi_choice',
    hint: null,
    position: 2,
    createdAt: '',
    archivedAt: null,
    options: [
      { id: 'o1', fieldId: 's', label: 'Vitamin D', position: 1, archivedAt: null },
      { id: 'o2', fieldId: 's', label: 'Omega-3', position: 2, archivedAt: null },
    ],
  },
  {
    id: 'w',
    label: 'Walked',
    type: 'yes_no',
    hint: null,
    position: 1,
    createdAt: '',
    archivedAt: null,
    options: [],
  },
  {
    id: 'g',
    label: 'Grateful, for',
    type: 'free_text',
    hint: null,
    position: 3,
    createdAt: '',
    archivedAt: '2026-12-05',
    options: [],
  },
];
const answers: Answer[] = [
  { day: '2026-12-02', fieldId: 'w', valueType: 'yes_no', value: false, updatedAt: '' },
  {
    day: '2026-12-01',
    fieldId: 's',
    valueType: 'multi_choice',
    value: ['o1', 'o2'],
    updatedAt: '',
  },
  {
    day: '2026-12-01',
    fieldId: 'g',
    valueType: 'free_text',
    value: 'Family "and" friends\nand tea',
    updatedAt: '',
  },
];

describe('journal download (FR-019)', () => {
  it('writes one row per day, active fields then removed ones, with labels and quoting', () => {
    expect(toCsv(fields, answers).split('\r\n')).toEqual([
      'date,Walked,Supplements,"Grateful, for"',
      '2026-12-01,,Vitamin D; Omega-3,"Family ""and"" friends\nand tea"',
      '2026-12-02,no,,',
      '',
    ]);
  });
  it('includes every field, option and answer in the JSON copy', () => {
    const data = JSON.parse(toJson(fields, answers, new Date('2026-12-10T00:00:00Z')));
    expect(data.exportedAt).toBe('2026-12-10T00:00:00.000Z');
    expect(data.fields.map((f: Field) => f.id)).toEqual(['w', 's', 'g']);
    expect(data.fields[1].options).toHaveLength(2);
    expect(data.answers).toHaveLength(3);
  });
});
