// Journal download (FR-019, data-model.md "Export format").
import type { Answer, Field } from './types';

function orderedFields(fields: Field[]): Field[] {
  const byPos = [...fields].sort((a, b) => a.position - b.position);
  return [...byPos.filter((f) => !f.archivedAt), ...byPos.filter((f) => f.archivedAt)];
}

function csvCell(text: string): string {
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function formatAnswer(field: Field, answer: Answer): string {
  const label = (id: string) => field.options.find((o) => o.id === id)?.label ?? '';
  switch (answer.valueType) {
    case 'yes_no':
      return answer.value === true ? 'yes' : 'no';
    case 'single_choice':
      return typeof answer.value === 'string' ? label(answer.value) : '';
    case 'multi_choice':
      return Array.isArray(answer.value) ? answer.value.map(label).join('; ') : '';
    case 'free_text':
      return typeof answer.value === 'string' ? answer.value : '';
  }
}

export function toCsv(fields: Field[], answers: Answer[]): string {
  const cols = orderedFields(fields);
  const days = [...new Set(answers.map((a) => a.day))].sort();
  const index = new Map(answers.map((a) => [`${a.day}|${a.fieldId}`, a]));
  const header = ['date', ...cols.map((f) => f.label)].map(csvCell).join(',');
  const rows = days.map((day) =>
    [
      day,
      ...cols.map((f) => {
        const a = index.get(`${day}|${f.id}`);
        return a ? formatAnswer(f, a) : '';
      }),
    ]
      .map(csvCell)
      .join(','),
  );
  return [header, ...rows].join('\r\n') + '\r\n';
}

export function toJson(fields: Field[], answers: Answer[], exportedAt: Date = new Date()): string {
  return JSON.stringify(
    {
      exportedAt: exportedAt.toISOString(),
      fields: orderedFields(fields),
      answers: [...answers].sort((a, b) => (a.day + a.fieldId).localeCompare(b.day + b.fieldId)),
    },
    null,
    2,
  );
}
