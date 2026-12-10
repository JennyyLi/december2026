// Customise the journal: add, edit, reorder, remove and restore fields (US2).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { errorMessage } from '../domain/errors';
import { FIELD_TYPE_LABELS, type Field } from '../domain/types';
import { duplicateLabels } from '../domain/validation';
import { useJournalContext } from '../data/JournalProvider';
import { FieldEditor } from './FieldEditor';

interface Undo {
  field: Field;
}

export function CustomisePage() {
  const { journal, bump, revision } = useJournalContext();
  const { fieldId } = useParams();
  const navigate = useNavigate();
  const [fields, setFields] = useState<Field[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [undo, setUndo] = useState<Undo | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const load = useCallback(async () => {
    if (!journal) return;
    try {
      setFields(await journal.listFields({ includeArchived: true }));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [journal]);

  useEffect(() => {
    void load();
  }, [load, revision]);

  useEffect(() => () => clearTimeout(undoTimer.current), []);

  if (!journal) return null;

  const active = fields?.filter((f) => !f.archivedAt) ?? [];
  const removed = fields?.filter((f) => f.archivedAt) ?? [];
  const dupes = duplicateLabels(active);
  const isNew = fieldId === 'new';
  const selected = fieldId && !isNew ? (fields?.find((f) => f.id === fieldId) ?? null) : null;

  async function act(fn: () => Promise<void>) {
    setError(null);
    try {
      await fn();
      bump();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function remove(field: Field) {
    void act(async () => {
      await journal!.archiveField(field.id);
      if (fieldId === field.id) navigate('/customise');
      clearTimeout(undoTimer.current);
      setUndo({ field });
      undoTimer.current = setTimeout(() => setUndo(null), 8000);
    });
  }

  function duplicateOf(label: string, id: string | null): boolean {
    const key = label.trim().toLowerCase();
    return active.some((f) => f.id !== id && f.label.trim().toLowerCase() === key);
  }

  const editorOpen = isNew || selected !== null;

  return (
    <div>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: '1.9rem' }}>Customise your journal</h1>
          <p className="muted" style={{ margin: '0.25rem 0 0' }}>
            Add the goals and questions you want each day. You can change anything at any time.
          </p>
        </div>
        <button
          className="btn btn-primary"
          type="button"
          onClick={() => navigate('/customise/new')}
        >
          + Add field
        </button>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {fields === null ? (
        !error && <p role="status">Loading…</p>
      ) : (
        <div className="customise">
          <div>
            {active.length === 0 ? (
              <div className="empty">
                <p>No fields yet. Add your first one.</p>
              </div>
            ) : (
              <ol className="field-list" aria-label="Your fields">
                {active.map((f, i) => (
                  <li key={f.id} className={`field-row${f.id === fieldId ? ' selected' : ''}`}>
                    <button
                      type="button"
                      className="field-row-main"
                      aria-label={`Edit ${f.label}`}
                      aria-current={f.id === fieldId ? 'true' : undefined}
                      onClick={() => navigate(`/customise/${f.id}`)}
                    >
                      <span className="field-row-label">{f.label}</span>
                      <span className="field-row-type">
                        {FIELD_TYPE_LABELS[f.type]}
                        {dupes.has(f.label.trim().toLowerCase()) && ' · same name as another field'}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Move ${f.label} up`}
                      disabled={i === 0}
                      onClick={() => void act(() => journal.moveField(f.id, 'up'))}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Move ${f.label} down`}
                      disabled={i === active.length - 1}
                      onClick={() => void act(() => journal.moveField(f.id, 'down'))}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Remove ${f.label}`}
                      onClick={() => remove(f)}
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ol>
            )}

            {removed.length > 0 && (
              <section aria-labelledby="removed-title">
                <h2 id="removed-title" className="section-title">
                  Removed fields
                </h2>
                <p className="muted" style={{ marginTop: 0 }}>
                  Their past answers are kept. Restore a field to use it again.
                </p>
                <ul className="field-list">
                  {removed.map((f) => (
                    <li key={f.id} className="field-row">
                      <span className="field-row-main" style={{ cursor: 'default' }}>
                        <span className="field-row-label">{f.label}</span>
                        <span className="field-row-type">{FIELD_TYPE_LABELS[f.type]}</span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-small"
                        aria-label={`Restore ${f.label}`}
                        onClick={() => void act(() => journal.restoreField(f.id))}
                      >
                        Restore
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <div>
            {editorOpen ? (
              <FieldEditor
                key={selected?.id ?? 'new'}
                journal={journal}
                field={selected}
                duplicateOf={duplicateOf}
                onSaved={(saved) => {
                  bump();
                  navigate(`/customise/${saved.id}`);
                }}
                onCancel={() => navigate('/customise')}
              />
            ) : (
              <div className="panel">
                <p style={{ margin: 0 }}>
                  Select a field to edit it, or add a new one. Changes show on your journal straight
                  away.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {undo && (
        <div className="snackbar" role="status">
          <span>Removed “{undo.field.label}”.</span>
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              const { field } = undo;
              setUndo(null);
              void act(() => journal.restoreField(field.id, { position: field.position }));
            }}
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
