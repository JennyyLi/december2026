import { screen, waitFor, within } from '@testing-library/react';
import { renderApp } from './render';
import { LocalBackend } from '../../src/data/localBackend';
import { addDays, today } from '../../src/domain/dates';

describe('day page (US1, US3, US4)', () => {
  it('shows the starter fields on first use (US1 scenario 1)', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Walked 5,000 steps' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'One thing I am grateful for' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(6);
    expect(screen.getByText('0 of 3 goals complete')).toBeInTheDocument();
  });

  it('keeps answers after leaving and coming back (US1 scenario 6)', async () => {
    const backend = new LocalBackend(localStorage, 'day-keep');
    const first = renderApp('/', backend);
    await first.user.click(await screen.findByRole('switch', { name: 'Read the Bible' }));
    await first.user.click(screen.getByLabelText('Good'));
    await first.user.type(
      screen.getByRole('textbox', { name: 'One thing I am grateful for' }),
      'Family',
    );
    await waitFor(async () => expect((await backend.loadAllAnswers()).length).toBe(3), {
      timeout: 3000,
    });
    expect(screen.getByText('1 of 3 goals complete')).toBeInTheDocument();
    first.unmount();

    renderApp('/', backend);
    expect(await screen.findByRole('switch', { name: 'Read the Bible' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByLabelText('Good')).toBeChecked();
    expect(screen.getByRole('textbox', { name: 'One thing I am grateful for' })).toHaveValue(
      'Family',
    );
  });

  it('shows "All goals complete" when every yes/no goal is done (US4)', async () => {
    const { user } = renderApp('/');
    for (const name of ['Walked 5,000 steps', 'Slept 8 hours', 'Read the Bible']) {
      await user.click(await screen.findByRole('switch', { name }));
    }
    expect(screen.getByText('All 3 goals complete 🎉')).toBeInTheDocument();
  });

  it('opens a past day and blocks future days (US3)', async () => {
    const yesterday = addDays(today(), -1);
    const { user } = renderApp(`/day/${yesterday}`);
    expect(await screen.findByRole('link', { name: 'Back to today' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next day' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Next day' }));
    expect(await screen.findByRole('heading', { name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled();
  });

  it('refuses a future date', async () => {
    renderApp(`/day/${addDays(today(), 2)}`);
    expect(await screen.findByText("That day hasn't happened yet")).toBeInTheDocument();
  });

  it('prompts to add fields when all are removed', async () => {
    const backend = new LocalBackend(localStorage, 'empty');
    for (const f of await backend.loadFields())
      await backend.updateField(f.id, { archivedAt: 'x' });
    renderApp('/', backend);
    const link = await screen.findByRole('link', { name: 'Add your first field' });
    expect(link).toHaveAttribute('href', '/customise');
  });

  it('shows removed fields read-only on days they were answered', async () => {
    const backend = new LocalBackend(localStorage, 'removed');
    const day = addDays(today(), -1);
    const mood = (await backend.loadFields()).find((f) => f.label === 'Mood')!;
    await backend.upsertAnswer({
      day,
      fieldId: mood.id,
      valueType: 'single_choice',
      value: mood.options[0]!.id,
    });
    await backend.updateField(mood.id, { archivedAt: 'x' });
    renderApp(`/day/${day}`, backend);
    const card = (await screen.findByRole('heading', { name: 'Mood' })).closest('section')!;
    expect(within(card).getByText('Great')).toBeInTheDocument();
    expect(within(card).getByText(/has been removed/)).toBeInTheDocument();
  });
});
