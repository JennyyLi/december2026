import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { CheckboxGroup, RadioGroup, TextArea, Toggle } from '../../src/components/inputs';
import type { Option } from '../../src/domain/types';

const options: Option[] = ['Great', 'Good', 'Low'].map((label, i) => ({
  id: label.toLowerCase(),
  fieldId: 'f',
  label,
  position: i + 1,
  archivedAt: null,
}));

function Harness<T>({
  initial,
  children,
}: {
  initial: T;
  children: (v: T, set: (v: T) => void) => React.ReactNode;
}) {
  const [v, setV] = useState(initial);
  return <>{children(v, setV)}</>;
}

describe('field inputs (US1 scenarios 2–5)', () => {
  it('yes/no toggle switches between yes and no', async () => {
    const user = userEvent.setup();
    render(
      <Harness initial={false}>
        {(v, set) => <Toggle label="Walked" checked={v} onChange={set} />}
      </Harness>,
    );
    const toggle = screen.getByRole('switch', { name: 'Walked' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    await user.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  it('single choice keeps only one option and can be cleared', async () => {
    const user = userEvent.setup();
    render(
      <Harness<string | null> initial={null}>
        {(v, set) => <RadioGroup label="Mood" options={options} value={v} onChange={set} />}
      </Harness>,
    );
    await user.click(screen.getByLabelText('Great'));
    await user.click(screen.getByLabelText('Low'));
    expect(screen.getByLabelText('Low')).toBeChecked();
    expect(screen.getByLabelText('Great')).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByLabelText('Low')).not.toBeChecked();
  });

  it('multiple choice keeps several options and unticks one by one', async () => {
    const user = userEvent.setup();
    render(
      <Harness<string[]> initial={[]}>
        {(v, set) => (
          <CheckboxGroup label="Supplements" options={options} value={v} onChange={set} />
        )}
      </Harness>,
    );
    await user.click(screen.getByLabelText('Great'));
    await user.click(screen.getByLabelText('Low'));
    expect(screen.getByLabelText('Great')).toBeChecked();
    expect(screen.getByLabelText('Low')).toBeChecked();
    await user.click(screen.getByLabelText('Great'));
    expect(screen.getByLabelText('Great')).not.toBeChecked();
    expect(screen.getByLabelText('Low')).toBeChecked();
  });

  it('free text keeps line breaks', async () => {
    const user = userEvent.setup();
    render(
      <Harness initial="">
        {(v, set) => <TextArea label="Grateful" value={v} onChange={set} />}
      </Harness>,
    );
    const box = screen.getByRole('textbox', { name: 'Grateful' });
    await user.type(box, 'Sun{Enter}Tea');
    expect(box).toHaveValue('Sun\nTea');
  });
});
