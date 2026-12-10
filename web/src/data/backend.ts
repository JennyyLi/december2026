// Storage backend used by the repository. Two implementations: Supabase (real accounts) and
// local preview (this browser only, for trying the site without a Supabase project).
import type { Answer, AnswerValue, Field, FieldType } from '../domain/types';

export interface NewField {
  label: string;
  type: FieldType;
  hint: string | null;
  position: number;
}

export type FieldPatch = Partial<{
  label: string;
  type: FieldType;
  hint: string | null;
  position: number;
  archivedAt: string | null;
}>;

export interface NewOption {
  fieldId: string;
  label: string;
  position: number;
}

export type OptionPatch = Partial<{ label: string; position: number; archivedAt: string | null }>;

export interface AnswerWrite {
  day: string;
  fieldId: string;
  valueType: FieldType;
  value: AnswerValue;
}

export interface Backend {
  /** All fields of the signed-in user, including archived ones, each with all its options. */
  loadFields(): Promise<Field[]>;
  insertField(field: NewField): Promise<string>;
  updateField(id: string, patch: FieldPatch): Promise<void>;
  insertOption(option: NewOption): Promise<string>;
  updateOption(id: string, patch: OptionPatch): Promise<void>;
  /** Answers with from <= day <= to. */
  loadAnswers(from: string, to: string): Promise<Answer[]>;
  loadAllAnswers(): Promise<Answer[]>;
  countAnswers(fieldId: string): Promise<number>;
  upsertAnswer(answer: AnswerWrite): Promise<void>;
  deleteAnswer(day: string, fieldId: string): Promise<void>;
}
