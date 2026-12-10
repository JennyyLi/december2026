// Inputs for the four field types (FR-001). All keyboard accessible.
import { useId } from 'react';
import type { Option } from '../domain/types';

export function Toggle(props: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      className="toggle"
      aria-checked={props.checked}
      aria-label={props.label}
      disabled={props.disabled}
      onClick={() => props.onChange(!props.checked)}
    >
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-thumb" />
      </span>
      <span>{props.checked ? 'Yes' : 'No'}</span>
    </button>
  );
}

export function RadioGroup(props: {
  label: string;
  options: Option[];
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className="choices" aria-label={props.label} disabled={props.disabled}>
      {props.options.map((o) => (
        <label key={o.id} className="choice">
          <input
            type="radio"
            name={name}
            value={o.id}
            checked={props.value === o.id}
            onChange={() => props.onChange(o.id)}
            onClick={() => {
              // Clicking the selected option again clears it.
              if (props.value === o.id) props.onChange(null);
            }}
          />
          {o.label}
        </label>
      ))}
      {props.value !== null && !props.disabled && (
        <button type="button" className="link-btn btn-small" onClick={() => props.onChange(null)}>
          Clear
        </button>
      )}
    </fieldset>
  );
}

export function CheckboxGroup(props: {
  label: string;
  options: Option[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}) {
  const toggle = (id: string) => {
    const set = new Set(props.value);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    // Keep the options' order.
    props.onChange(props.options.map((o) => o.id).filter((x) => set.has(x)));
  };
  return (
    <fieldset className="choices" aria-label={props.label} disabled={props.disabled}>
      {props.options.map((o) => (
        <label key={o.id} className="choice">
          <input
            type="checkbox"
            checked={props.value.includes(o.id)}
            onChange={() => toggle(o.id)}
          />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}

export function TextArea(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
}) {
  return (
    <textarea
      className="textarea"
      aria-label={props.label}
      value={props.value}
      maxLength={10000}
      disabled={props.disabled}
      placeholder="Write here…"
      onChange={(e) => props.onChange(e.target.value)}
      onBlur={props.onBlur}
    />
  );
}
