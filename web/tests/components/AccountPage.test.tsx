import { screen } from '@testing-library/react';
import { renderApp } from './render';

describe('account page (FR-019, FR-020)', () => {
  it('downloads the journal as CSV and JSON', async () => {
    const created: Blob[] = [];
    const createObjectURL = vi.fn((b: Blob) => {
      created.push(b);
      return 'blob:x';
    });
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const { user } = renderApp('/account');
    await user.click(await screen.findByRole('button', { name: 'Download my journal' }));
    expect(await screen.findByText('Downloaded.')).toBeInTheDocument();
    expect(created.map((b) => b.type)).toEqual(['text/csv;charset=utf-8', 'application/json']);
    expect(await created[0]!.text()).toMatch(/^date,"Walked 5,000 steps",Slept 8 hours/);
  });

  it('only deletes after typing DELETE', async () => {
    const { user } = renderApp('/account');
    await user.click(await screen.findByRole('button', { name: 'Delete my account…' }));
    const confirm = screen.getByRole('button', { name: 'Delete everything' });
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText('Type DELETE to confirm'), 'DELETE');
    expect(confirm).toBeEnabled();
  });
});
