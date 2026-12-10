// Journal repository (specs/001-customisable-journal/contracts/repository.md).
import { buildDay, buildMonthOverview } from '../domain/day';
import { daysInMonth } from '../domain/dates';
import { JournalError } from '../domain/errors';
import {
  activeOptions,
  isChoiceType,
  type Answer,
  type AnswerValue,
  type Day,
  type DayOverview,
  type Field,
  type FieldType,
} from '../domain/types';
import {
  validateAnswerValue,
  validateDay,
  validateFieldLabel,
  validateHint,
  validateOptionCount,
  validateOptionLabel,
} from '../domain/validation';
import type { Backend } from './backend';

export interface FieldDraft {
  label: string;
  type: FieldType;
  hint?: string | null;
  /** For choice types: options in order. Existing options keep their id; new ones have none. */
  options?: { id?: string; label: string }[];
}

export type SaveFieldResult =
  { needsConfirmation: true } | { needsConfirmation: false; field: Field };

const now = () => new Date().toISOString();
const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;

export class Journal {
  constructor(private readonly backend: Backend) {}

  async listFields(opts: { includeArchived?: boolean } = {}): Promise<Field[]> {
    const fields = (await this.backend.loadFields()).sort(byPosition);
    return opts.includeArchived ? fields : fields.filter((f) => f.archivedAt === null);
  }

  private async getField(id: string): Promise<Field> {
    const field = (await this.backend.loadFields()).find((f) => f.id === id);
    if (!field) throw new JournalError('NOT_FOUND');
    return field;
  }

  private async nextPosition(): Promise<number> {
    const fields = await this.backend.loadFields();
    return fields.reduce((max, f) => Math.max(max, f.position), 0) + 1;
  }

  async createField(draft: FieldDraft): Promise<Field> {
    const label = validateFieldLabel(draft.label);
    const hint = validateHint(draft.hint);
    const optionLabels = isChoiceType(draft.type)
      ? (draft.options ?? []).map((o) => validateOptionLabel(o.label))
      : [];
    validateOptionCount(draft.type, optionLabels.length);
    const id = await this.backend.insertField({
      label,
      type: draft.type,
      hint,
      position: await this.nextPosition(),
    });
    for (const [i, optionLabel] of optionLabels.entries()) {
      await this.backend.insertOption({ fieldId: id, label: optionLabel, position: i + 1 });
    }
    return this.getField(id);
  }

  /**
   * Save every part of a field from the editor: label, hint, type and options (FR-009).
   * Changing the type of a field that has answers needs `confirmed` (returns needsConfirmation).
   */
  async saveField(
    id: string,
    draft: FieldDraft,
    opts: { confirmed?: boolean } = {},
  ): Promise<SaveFieldResult> {
    const field = await this.getField(id);
    const label = validateFieldLabel(draft.label);
    const hint = validateHint(draft.hint);
    const choice = isChoiceType(draft.type);
    const options = choice
      ? (draft.options ?? []).map((o) => ({ id: o.id, label: validateOptionLabel(o.label) }))
      : [];
    validateOptionCount(draft.type, options.length);

    if (draft.type !== field.type && !opts.confirmed) {
      if ((await this.backend.countAnswers(id)) > 0) return { needsConfirmation: true };
    }

    await this.backend.updateField(id, { label, hint, type: draft.type });

    if (choice) {
      const keep = new Set(options.filter((o) => o.id).map((o) => o.id));
      for (const existing of activeOptions(field)) {
        if (!keep.has(existing.id))
          await this.backend.updateOption(existing.id, { archivedAt: now() });
      }
      for (const [i, o] of options.entries()) {
        const existing = o.id ? field.options.find((x) => x.id === o.id) : undefined;
        if (existing) {
          if (existing.label !== o.label || existing.position !== i + 1 || existing.archivedAt) {
            await this.backend.updateOption(existing.id, {
              label: o.label,
              position: i + 1,
              archivedAt: null,
            });
          }
        } else {
          await this.backend.insertOption({ fieldId: id, label: o.label, position: i + 1 });
        }
      }
    }
    return { needsConfirmation: false, field: await this.getField(id) };
  }

  async moveField(id: string, direction: 'up' | 'down'): Promise<void> {
    const active = await this.listFields();
    const i = active.findIndex((f) => f.id === id);
    const j = direction === 'up' ? i - 1 : i + 1;
    const a = active[i];
    const b = active[j];
    if (!a || !b) return;
    await this.backend.updateField(a.id, { position: b.position });
    await this.backend.updateField(b.id, { position: a.position });
  }

  async archiveField(id: string): Promise<void> {
    await this.backend.updateField(id, { archivedAt: now() });
  }

  /** Bring a removed field back: at the end of the list, or at `position` (used by undo). */
  async restoreField(id: string, opts: { position?: number } = {}): Promise<void> {
    await this.backend.updateField(id, {
      archivedAt: null,
      position: opts.position ?? (await this.nextPosition()),
    });
  }

  async addOption(fieldId: string, label: string): Promise<void> {
    const field = await this.getField(fieldId);
    const position = field.options.reduce((m, o) => Math.max(m, o.position), 0) + 1;
    await this.backend.insertOption({ fieldId, label: validateOptionLabel(label), position });
  }

  async renameOption(fieldId: string, optionId: string, label: string): Promise<void> {
    await this.getField(fieldId);
    await this.backend.updateOption(optionId, { label: validateOptionLabel(label) });
  }

  async archiveOption(fieldId: string, optionId: string): Promise<void> {
    const field = await this.getField(fieldId);
    validateOptionCount(field.type, activeOptions(field).length - 1);
    await this.backend.updateOption(optionId, { archivedAt: now() });
  }

  async getDay(day: string): Promise<Day> {
    validateDay(day);
    const [fields, answers] = await Promise.all([
      this.backend.loadFields(),
      this.backend.loadAnswers(day, day),
    ]);
    return buildDay(day, fields, answers);
  }

  async listDays(month: string): Promise<DayOverview[]> {
    const days = daysInMonth(month);
    const [fields, answers] = await Promise.all([
      this.backend.loadFields(),
      this.backend.loadAnswers(days[0]!, days[days.length - 1]!),
    ]);
    return buildMonthOverview(days, fields, answers);
  }

  /** Validate an answer against the field's current type and options. Throws on problems. */
  async checkAnswer(day: string, fieldId: string, value: AnswerValue | null): Promise<Field> {
    validateDay(day);
    const field = await this.getField(fieldId);
    if (field.archivedAt) throw new JournalError('FIELD_ARCHIVED');
    if (value !== null) validateAnswerValue(field, value);
    return field;
  }

  /** Write (or clear, with null) an answer. Used by the save queue. */
  async writeAnswer(day: string, field: Field, value: AnswerValue | null): Promise<void> {
    if (value === null || (Array.isArray(value) && value.length === 0) || value === '') {
      await this.backend.deleteAnswer(day, field.id);
    } else {
      await this.backend.upsertAnswer({ day, fieldId: field.id, valueType: field.type, value });
    }
  }

  async exportData(): Promise<{ fields: Field[]; answers: Answer[] }> {
    const [fields, answers] = await Promise.all([
      this.backend.loadFields(),
      this.backend.loadAllAnswers(),
    ]);
    return { fields, answers };
  }
}
