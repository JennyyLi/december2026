// Supabase backend: rows are protected by row-level security (supabase/migrations).
import type { SupabaseClient } from '@supabase/supabase-js';
import { JournalError } from '../domain/errors';
import type { Answer, AnswerValue, Field, FieldType, Option } from '../domain/types';
import type { AnswerWrite, Backend, FieldPatch, NewField, NewOption, OptionPatch } from './backend';

interface FieldRow {
  id: string;
  label: string;
  type: FieldType;
  hint: string | null;
  position: number;
  created_at: string;
  archived_at: string | null;
}
interface OptionRow {
  id: string;
  field_id: string;
  label: string;
  position: number;
  archived_at: string | null;
}
interface AnswerRow {
  day: string;
  field_id: string;
  value_type: FieldType;
  value: AnswerValue;
  updated_at: string;
}

interface PgResult {
  error: { message: string; code?: string } | null;
  status?: number;
}

/** Turn a Supabase response error into a JournalError the UI understands. */
export function toJournalError(result: PgResult): JournalError {
  const { error, status } = result;
  const message = error?.message ?? '';
  if (status === 401 || error?.code === 'PGRST301' || /jwt|token/i.test(message))
    return new JournalError('SESSION_EXPIRED');
  if (!status || /fetch|network|load failed/i.test(message)) return new JournalError('NETWORK');
  if (error?.code === '23514' && /not_future/.test(message)) return new JournalError('FUTURE_DATE');
  return new JournalError('UNKNOWN', undefined);
}

function check<T extends PgResult>(result: T): T {
  if (result.error) throw toJournalError(result);
  return result;
}

async function run<T extends PgResult>(query: PromiseLike<T>): Promise<T> {
  try {
    return check(await query);
  } catch (e) {
    if (e instanceof JournalError) throw e;
    throw new JournalError('NETWORK');
  }
}

const fromField = (r: FieldRow, options: Option[]): Field => ({
  id: r.id,
  label: r.label,
  type: r.type,
  hint: r.hint,
  position: r.position,
  createdAt: r.created_at,
  archivedAt: r.archived_at,
  options,
});

const fromOption = (r: OptionRow): Option => ({
  id: r.id,
  fieldId: r.field_id,
  label: r.label,
  position: r.position,
  archivedAt: r.archived_at,
});

const fromAnswer = (r: AnswerRow): Answer => ({
  day: r.day,
  fieldId: r.field_id,
  valueType: r.value_type,
  value: r.value,
  updatedAt: r.updated_at,
});

function fieldPatchRow(patch: FieldPatch): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (patch.label !== undefined) row.label = patch.label;
  if (patch.type !== undefined) row.type = patch.type;
  if (patch.hint !== undefined) row.hint = patch.hint;
  if (patch.position !== undefined) row.position = patch.position;
  if (patch.archivedAt !== undefined) row.archived_at = patch.archivedAt;
  return row;
}

export class SupabaseBackend implements Backend {
  constructor(private readonly db: SupabaseClient) {}

  async loadFields(): Promise<Field[]> {
    const [fields, options] = await Promise.all([
      run(this.db.from('field').select('id,label,type,hint,position,created_at,archived_at')),
      run(this.db.from('field_option').select('id,field_id,label,position,archived_at')),
    ]);
    const opts = ((options.data ?? []) as OptionRow[]).map(fromOption);
    return ((fields.data ?? []) as FieldRow[]).map((r) =>
      fromField(
        r,
        opts.filter((o) => o.fieldId === r.id).sort((a, b) => a.position - b.position),
      ),
    );
  }

  async insertField(field: NewField): Promise<string> {
    const res = await run(this.db.from('field').insert(field).select('id').single());
    return (res.data as { id: string }).id;
  }

  async updateField(id: string, patch: FieldPatch): Promise<void> {
    await run(this.db.from('field').update(fieldPatchRow(patch)).eq('id', id));
  }

  async insertOption(option: NewOption): Promise<string> {
    const res = await run(
      this.db
        .from('field_option')
        .insert({ field_id: option.fieldId, label: option.label, position: option.position })
        .select('id')
        .single(),
    );
    return (res.data as { id: string }).id;
  }

  async updateOption(id: string, patch: OptionPatch): Promise<void> {
    const row: Record<string, unknown> = {};
    if (patch.label !== undefined) row.label = patch.label;
    if (patch.position !== undefined) row.position = patch.position;
    if (patch.archivedAt !== undefined) row.archived_at = patch.archivedAt;
    await run(this.db.from('field_option').update(row).eq('id', id));
  }

  async loadAnswers(from: string, to: string): Promise<Answer[]> {
    const res = await run(
      this.db
        .from('answer')
        .select('day,field_id,value_type,value,updated_at')
        .gte('day', from)
        .lte('day', to),
    );
    return ((res.data ?? []) as AnswerRow[]).map(fromAnswer);
  }

  async loadAllAnswers(): Promise<Answer[]> {
    const pageSize = 1000;
    const all: Answer[] = [];
    for (let page = 0; ; page++) {
      const res = await run(
        this.db
          .from('answer')
          .select('day,field_id,value_type,value,updated_at')
          .order('day')
          .order('field_id')
          .range(page * pageSize, page * pageSize + pageSize - 1),
      );
      const rows = (res.data ?? []) as AnswerRow[];
      all.push(...rows.map(fromAnswer));
      if (rows.length < pageSize) return all;
    }
  }

  async countAnswers(fieldId: string): Promise<number> {
    const res = await run(
      this.db.from('answer').select('day', { count: 'exact', head: true }).eq('field_id', fieldId),
    );
    return (res as { count: number | null }).count ?? 0;
  }

  async upsertAnswer(answer: AnswerWrite): Promise<void> {
    await run(
      this.db.from('answer').upsert(
        {
          day: answer.day,
          field_id: answer.fieldId,
          value_type: answer.valueType,
          value: answer.value,
        },
        { onConflict: 'user_id,day,field_id' },
      ),
    );
  }

  async deleteAnswer(day: string, fieldId: string): Promise<void> {
    await run(this.db.from('answer').delete().eq('day', day).eq('field_id', fieldId));
  }
}
