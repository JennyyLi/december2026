// Preview backend: keeps the journal in this browser's localStorage. Used when no Supabase
// project is configured, and in tests.
import { STARTER_FIELDS } from '../domain/starter';
import type { Answer, Field, Option } from '../domain/types';
import type { AnswerWrite, Backend, FieldPatch, NewField, NewOption, OptionPatch } from './backend';

interface Store {
  fields: Omit<Field, 'options'>[];
  options: Option[];
  answers: Answer[];
}

const KEY = 'journal-preview-v1';

function newId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
  );
}

export class LocalBackend implements Backend {
  constructor(
    private readonly storage: Storage = localStorage,
    private readonly key: string = KEY,
  ) {}

  private read(): Store {
    const raw = this.storage.getItem(this.key);
    if (raw) return JSON.parse(raw) as Store;
    const store = seed();
    this.write(store);
    return store;
  }

  private write(store: Store): void {
    this.storage.setItem(this.key, JSON.stringify(store));
  }

  async loadFields(): Promise<Field[]> {
    const s = this.read();
    return s.fields.map((f) => ({
      ...f,
      options: s.options.filter((o) => o.fieldId === f.id).sort((a, b) => a.position - b.position),
    }));
  }

  async insertField(field: NewField): Promise<string> {
    const s = this.read();
    const id = newId();
    s.fields.push({ ...field, id, createdAt: new Date().toISOString(), archivedAt: null });
    this.write(s);
    return id;
  }

  async updateField(id: string, patch: FieldPatch): Promise<void> {
    const s = this.read();
    s.fields = s.fields.map((f) => (f.id === id ? { ...f, ...patch } : f));
    this.write(s);
  }

  async insertOption(option: NewOption): Promise<string> {
    const s = this.read();
    const id = newId();
    s.options.push({ ...option, id, archivedAt: null });
    this.write(s);
    return id;
  }

  async updateOption(id: string, patch: OptionPatch): Promise<void> {
    const s = this.read();
    s.options = s.options.map((o) => (o.id === id ? { ...o, ...patch } : o));
    this.write(s);
  }

  async loadAnswers(from: string, to: string): Promise<Answer[]> {
    return this.read().answers.filter((a) => a.day >= from && a.day <= to);
  }

  async loadAllAnswers(): Promise<Answer[]> {
    return this.read().answers;
  }

  async countAnswers(fieldId: string): Promise<number> {
    return this.read().answers.filter((a) => a.fieldId === fieldId).length;
  }

  async upsertAnswer(answer: AnswerWrite): Promise<void> {
    const s = this.read();
    s.answers = s.answers.filter((a) => !(a.day === answer.day && a.fieldId === answer.fieldId));
    s.answers.push({ ...answer, updatedAt: new Date().toISOString() });
    this.write(s);
  }

  async deleteAnswer(day: string, fieldId: string): Promise<void> {
    const s = this.read();
    s.answers = s.answers.filter((a) => !(a.day === day && a.fieldId === fieldId));
    this.write(s);
  }

  /** Remove everything (preview-mode "delete account"). */
  clear(): void {
    this.storage.removeItem(this.key);
  }
}

function seed(): Store {
  const store: Store = { fields: [], options: [], answers: [] };
  const createdAt = new Date().toISOString();
  STARTER_FIELDS.forEach((f, i) => {
    const id = newId();
    store.fields.push({
      id,
      label: f.label,
      type: f.type,
      hint: null,
      position: i + 1,
      createdAt,
      archivedAt: null,
    });
    (f.options ?? []).forEach((label, j) =>
      store.options.push({ id: newId(), fieldId: id, label, position: j + 1, archivedAt: null }),
    );
  });
  return store;
}
