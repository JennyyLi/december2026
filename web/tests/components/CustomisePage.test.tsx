import { screen, waitFor, within } from '@testing-library/react';
import { renderApp } from './render';
import { LocalBackend } from '../../src/data/localBackend';
import { today } from '../../src/domain/dates';

describe('customise page (US2)', () => {
  it('adds a multiple-choice field with three options that shows on today (US2 scenarios 1, 2; SC-005)', async () => {
    const { user } = renderApp('/customise');
    await user.click(await screen.findByRole('button', { name: '+ Add field' }));
    await user.type(screen.getByLabelText('Name'), 'Breakfast');
    await user.selectOptions(screen.getByLabelText('Type'), 'multi_choice');
    await user.type(screen.getByLabelText('Option 1'), 'Eggs');
    await user.type(screen.getByLabelText('Option 2'), 'Toast');
    await user.click(screen.getByRole('button', { name: '+ Add option' }));
    await user.type(screen.getByLabelText('Option 3'), 'Fruit');
    await user.click(screen.getByRole('button', { name: 'Add field' }));
    expect(await screen.findByRole('button', { name: 'Edit Breakfast' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Today' }));
    const card = (await screen.findByRole('heading', { name: 'Breakfast' })).closest('section')!;
    await user.click(within(card).getByLabelText('Toast'));
    expect(within(card).getByLabelText('Toast')).toBeChecked();
  });

  it('refuses an empty name and a choice field with one option (US2 scenarios 2, 6)', async () => {
    const { user } = renderApp('/customise/new');
    await user.click(await screen.findByRole('button', { name: 'Add field' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Please give this field a name.');
    await user.type(screen.getByLabelText('Name'), 'Mood 2');
    await user.selectOptions(screen.getByLabelText('Type'), 'single_choice');
    await user.type(screen.getByLabelText('Option 1'), 'Only');
    await user.click(screen.getByRole('button', { name: 'Add field' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('at least 2 options');
  });

  it('renames, reorders and removes fields with undo (US2 scenarios 3, 4, 5)', async () => {
    const { user } = renderApp('/customise');
    await user.click(await screen.findByRole('button', { name: 'Edit Mood' }));
    const name = screen.getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'How I feel');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('button', { name: 'Edit How I feel' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Move One thing I am grateful for up' }));
    await waitFor(() => {
      const labels = within(screen.getByRole('list', { name: 'Your fields' }))
        .getAllByRole('button', { name: /^Edit / })
        .map((b) => b.textContent);
      expect(labels[4]).toMatch(/^One thing I am grateful for/);
    });

    await user.click(screen.getByRole('button', { name: 'Remove Slept 8 hours' }));
    expect(await screen.findByText(/Removed “Slept 8 hours”/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Restore Slept 8 hours' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Restore Slept 8 hours' }),
      ).not.toBeInTheDocument(),
    );
    const labels = within(screen.getByRole('list', { name: 'Your fields' }))
      .getAllByRole('button', { name: /^Edit / })
      .map((b) => b.getAttribute('aria-label'));
    expect(labels[1]).toBe('Edit Slept 8 hours');
  });

  it('asks before changing the type of a field with answers (US2 scenario 7, FR-009)', async () => {
    const backend = new LocalBackend(localStorage, 'retype');
    const bible = (await backend.loadFields()).find((f) => f.label === 'Read the Bible')!;
    await backend.upsertAnswer({
      day: today(),
      fieldId: bible.id,
      valueType: 'yes_no',
      value: true,
    });
    const { user } = renderApp(`/customise/${bible.id}`, backend);
    await user.selectOptions(await screen.findByLabelText('Type'), 'free_text');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(
      await screen.findByRole('alertdialog', { name: 'Confirm type change' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Change type' }));
    await waitFor(async () =>
      expect((await backend.loadFields()).find((f) => f.id === bible.id)!.type).toBe('free_text'),
    );
  });

  it('warns about duplicate names', async () => {
    const { user } = renderApp('/customise/new');
    await user.type(await screen.findByLabelText('Name'), 'mood');
    expect(screen.getByText('Another field already has this name.')).toBeInTheDocument();
  });
});
