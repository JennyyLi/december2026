// One field on a day's page: label, hint, input and save state.
import { activeOptions, type AnswerValue, type DayField, type Option } from '../domain/types';
import type { SaveStatus } from '../data/saveQueue';
import { CheckboxGroup, RadioGroup, TextArea, Toggle } from './inputs';

interface Props {
  item: DayField;
  value: AnswerValue | null;
  status: SaveStatus;
  onChange: (value: AnswerValue | null, opts?: { debounce?: boolean }) => void;
  onBlur?: () => void;
}

function optionLabel(options: Option[], id: string): string {
  const o = options.find((x) => x.id === id);
  if (!o) return 'Unknown option';
  return o.archivedAt ? `${o.label} (no longer available)` : o.label;
}

/** An answer shown as it was recorded (removed field, or field type changed since). */
export function RecordedAnswer({ item }: { item: DayField }) {
  const a = item.answer;
  if (!a) return <p className="muted">No answer.</p>;
  const options = item.field.options;
  switch (a.valueType) {
    case 'yes_no':
      return <p>{a.value === true ? 'Yes' : 'No'}</p>;
    case 'single_choice':
      return <p>{typeof a.value === 'string' ? optionLabel(options, a.value) : ''}</p>;
    case 'multi_choice':
      return (
        <p>
          {Array.isArray(a.value) && a.value.length
            ? a.value.map((id) => optionLabel(options, id)).join(', ')
            : 'None'}
        </p>
      );
    case 'free_text':
      return <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{String(a.value)}</p>;
  }
}

export function FieldCard({ item, value, status, onChange, onBlur }: Props) {
  const { field } = item;
  const labelId = `field-${field.id}`;

  let body;
  if (item.readOnly) {
    body = (
      <>
        <RecordedAnswer item={item} />
        <p className="card-hint">
          {field.archivedAt
            ? 'This field has been removed. The answer is kept as it was recorded.'
            : 'This answer was recorded before the field changed type, so it is shown as recorded.'}
        </p>
        {!field.archivedAt && (
          <button type="button" className="btn btn-small" onClick={() => onChange(null)}>
            Clear and answer again
          </button>
        )}
      </>
    );
  } else {
    const options = activeOptions(field);
    // Show archived options that are still selected on this day, so nothing silently disappears.
    const selectedArchived = field.options.filter(
      (o) => o.archivedAt && (value === o.id || (Array.isArray(value) && value.includes(o.id))),
    );
    switch (field.type) {
      case 'yes_no':
        body = (
          <Toggle label={field.label} checked={value === true} onChange={(v) => onChange(v)} />
        );
        break;
      case 'single_choice':
        body = (
          <RadioGroup
            label={field.label}
            options={[...options, ...selectedArchived]}
            value={typeof value === 'string' ? value : null}
            onChange={(v) => onChange(v)}
          />
        );
        break;
      case 'multi_choice':
        body = (
          <CheckboxGroup
            label={field.label}
            options={[...options, ...selectedArchived]}
            value={Array.isArray(value) ? value : []}
            onChange={(v) => onChange(v.length ? v : null)}
          />
        );
        break;
      case 'free_text':
        body = (
          <TextArea
            label={field.label}
            value={typeof value === 'string' ? value : ''}
            onChange={(v) => onChange(v === '' ? null : v, { debounce: true })}
            onBlur={onBlur}
          />
        );
        break;
    }
  }

  return (
    <section className={`card${item.readOnly ? ' read-only' : ''}`} aria-labelledby={labelId}>
      <div className="card-head">
        <div>
          <h2 id={labelId} className="card-label" style={{ fontFamily: 'inherit' }}>
            {field.label}
          </h2>
          {field.hint && <p className="card-hint">{field.hint}</p>}
        </div>
        {status !== 'saved' && (
          <span className={`save-status ${status}`} role="status">
            {status === 'saving' ? 'Saving…' : 'Not saved yet'}
          </span>
        )}
      </div>
      <div className="card-body">{body}</div>
    </section>
  );
}
