import { screen } from '@testing-library/react';
import { renderApp } from './render';
import { LocalBackend } from '../../src/data/localBackend';
import { addDays, monthOf, today } from '../../src/domain/dates';

describe('history (US3, US4)', () => {
  it('marks days with entries and days with all goals complete', async () => {
    const backend = new LocalBackend(localStorage, 'history');
    const fields = await backend.loadFields();
    const goals = fields.filter((f) => f.type === 'yes_no');
    const t = today();
    for (const g of goals)
      await backend.upsertAnswer({ day: t, fieldId: g.id, valueType: 'yes_no', value: true });
    const earlier = addDays(t, -1);
    const sameMonth = monthOf(earlier) === monthOf(t);
    if (sameMonth)
      await backend.upsertAnswer({
        day: earlier,
        fieldId: goals[0]!.id,
        valueType: 'yes_no',
        value: false,
      });

    renderApp('/history', backend);
    const todayLink = await screen.findByRole('link', { name: /all goals complete/ });
    expect(todayLink).toHaveAttribute('href', '/');
    if (sameMonth) {
      expect(screen.getByRole('link', { name: /has an entry/ })).toHaveAttribute(
        'href',
        `/day/${earlier}`,
      );
    }
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
  });

  it('does not link to future days', async () => {
    renderApp('/history');
    await screen.findByRole('button', { name: 'Previous month' });
    const future = screen.queryAllByLabelText(/in the future/);
    future.forEach((el) => expect(el.tagName).toBe('SPAN'));
  });
});
