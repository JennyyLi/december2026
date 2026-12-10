// Edit every part of a field at any time (US2, FR-002, FR-003, FR-009, FR-012).
import { useState, type FormEvent } from 'react';
import { errorMessage } from '../domain/errors';
import {
  FIELD_TYPES,
  FIELD_TYPE_LABELS,
  activeOptions,
  isChoiceType,
  type Field,
  type FieldType,
} from '../domain/types';
import { LIMITS } from '../domain/validation';
import type { Journal } from '../data/repository';

interface DraftOption {
  key: string;
  id?: string;
  label: string;
}

/** Render with `key={field id}` so the form resets when switching fields, not on every reload. */
interface Props {
  journal: Journal;
  /** The field to edit, or null to add a new one. */
  field: Field | null;
  initialType?: FieldType;
  duplicateOf: (label: string, id: string | null) => boolean;
  onSaved: (field: Field) => void;
  onCancel: () => void;
}

let nextKey = 0;
const key = () => `opt-${nextKey++}`;

function draftOptions(field: Field | null): DraftOption[] {
  if (!field) return [];
  return activeOptions(field).map((o) => ({ key: key(), id: o.id, label: o.label }));
}

export function FieldEditor({
  journal,
  field,
  initialType,
  duplicateOf,
  onSaved,
  onCancel,
}: Props) {
  const [label, setLabel] = useState(field?.label ?? '');
  const [hint, setHint] = useState(field?.hint ?? '');
  const [type, setType] = useState<FieldType>(field?.type ?? initialType ?? 'yes_no');
  const [options, setOptions] = useState<DraftOption[]>(() => {
    const existing = draftOptions(field);
    if (existing.length) return existing;
    return [
      { key: key(), label: '' },
      { key: key(), label: '' },
    ];
  });
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const choice = isChoiceType(type);

  async function save(confirmed = false, e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    setBusy(true);
    const draft = {
      label,
      hint,
      type,
      options: choice
        ? options
            .filter((o) => o.label.trim() !== '' || o.id)
            .map((o) => ({ id: o.id, label: o.label }))
        : [],
    };
    try {
      if (field) {
        const result = await journal.saveField(field.id, draft, { confirmed });
        if (result.needsConfirmation) {
          setConfirming(true);
          return;
        }
        setConfirming(false);
        onSaved(result.field);
      } else {
        onSaved(await journal.createField(draft));
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const move = (i: number, delta: number) =>
    setOptions((list) => {
      const next = [...list];
      const j = i + delta;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });

  return (
    <form
      className="panel"
      onSubmit={(e) => save(false, e)}
      aria-label={field ? 'Edit field' : 'New field'}
    >
      <h2 style={{ fontSize: '1.35rem', marginBottom: '1rem' }}>
        {field ? 'Edit field' : 'New field'}
      </h2>

      <div className="form-row">
        <label htmlFor="field-label">Name</label>
        <input
          id="field-label"
          className="text-input"
          value={label}
          maxLength={LIMITS.fieldLabel}
          placeholder="e.g. Walked 5,000 steps"
          onChange={(e) => setLabel(e.target.value)}
        />
        {label.trim() && duplicateOf(label, field?.id ?? null) && (
          <p className="warning">Another field already has this name.</p>
        )}
      </div>

      <div className="form-row">
        <label htmlFor="field-type">Type</label>
        <select
          id="field-type"
          className="select"
          value={type}
          onChange={(e) => {
            setType(e.target.value as FieldType);
            setConfirming(false);
          }}
        >
          {FIELD_TYPES.map((t) => (
            <option key={t} value={t}>
              {FIELD_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </div>

      {choice && (
        <fieldset className="form-row" style={{ border: 'none', padding: 0, margin: '0 0 1rem' }}>
          <legend className="form-label" style={{ marginBottom: '0.35rem' }}>
            Options
          </legend>
          {options.map((o, i) => (
            <div key={o.key} className="option-row">
              <input
                className="text-input"
                aria-label={`Option ${i + 1}`}
                value={o.label}
                maxLength={LIMITS.optionLabel}
                onChange={(e) =>
                  setOptions((list) =>
                    list.map((x) => (x.key === o.key ? { ...x, label: e.target.value } : x)),
                  )
                }
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={`Move option ${i + 1} up`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Move option ${i + 1} down`}
                disabled={i === options.length - 1}
                onClick={() => move(i, 1)}
              >
                ↓
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Remove option ${i + 1}`}
                onClick={() => setOptions((list) => list.filter((x) => x.key !== o.key))}
              >
                ✕
              </button>
            </div>
          ))}
          <div>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => setOptions((l) => [...l, { key: key(), label: '' }])}
            >
              + Add option
            </button>
          </div>
        </fieldset>
      )}

      <div className="form-row">
        <label htmlFor="field-hint">Hint (optional)</label>
        <input
          id="field-hint"
          className="text-input"
          value={hint}
          maxLength={LIMITS.hint}
          placeholder="e.g. Aim for 8 hours"
          onChange={(e) => setHint(e.target.value)}
        />
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {confirming ? (
        <div className="banner" role="alertdialog" aria-label="Confirm type change">
          <span>
            This field already has answers. Change its type? Past days keep the answers they have,
            shown as they were recorded.
          </span>
          <div className="toolbar" style={{ margin: 0 }}>
            <button
              type="button"
              className="btn btn-primary btn-small"
              disabled={busy}
              onClick={() => save(true)}
            >
              Change type
            </button>
            <button type="button" className="btn btn-small" onClick={() => setConfirming(false)}>
              Keep current type
            </button>
          </div>
        </div>
      ) : (
        <div className="toolbar" style={{ marginTop: '0.5rem' }}>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {field ? 'Save changes' : 'Add field'}
          </button>
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        </div>
      )}
    </form>
  );
}
