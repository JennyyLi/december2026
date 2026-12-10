// Domain types (specs/001-customisable-journal/data-model.md)

export const FIELD_TYPES = ['yes_no', 'single_choice', 'multi_choice', 'free_text'] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  yes_no: 'Yes / no',
  single_choice: 'Single choice',
  multi_choice: 'Multiple choice',
  free_text: 'Free text',
};

export function isChoiceType(type: FieldType): boolean {
  return type === 'single_choice' || type === 'multi_choice';
}

export interface Option {
  id: string;
  fieldId: string;
  label: string;
  position: number;
  archivedAt: string | null;
}

export interface Field {
  id: string;
  label: string;
  type: FieldType;
  hint: string | null;
  position: number;
  createdAt: string;
  archivedAt: string | null;
  /** All options, including archived ones, sorted by position. */
  options: Option[];
}

/** yes_no: boolean; single_choice: option id; multi_choice: option ids; free_text: text. */
export type AnswerValue = boolean | string | string[];

export interface Answer {
  day: string; // YYYY-MM-DD
  fieldId: string;
  valueType: FieldType;
  value: AnswerValue;
  updatedAt: string;
}

export interface DayField {
  field: Field;
  answer: Answer | null;
  /** True when the answer was recorded with a different field type; it is shown as recorded. */
  readOnly: boolean;
}

export interface GoalSummary {
  done: number;
  total: number;
  complete: boolean;
}

export interface Day {
  day: string;
  fields: DayField[];
  summary: GoalSummary | null;
}

export interface DayOverview {
  day: string;
  hasEntry: boolean;
  complete: boolean;
}

export function activeOptions(field: Field): Option[] {
  return field.options.filter((o) => o.archivedAt === null);
}
