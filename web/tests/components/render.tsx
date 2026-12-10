import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { AppRoutes } from '../../src/App';
import { LocalBackend } from '../../src/data/localBackend';
import { JournalProvider } from '../../src/data/JournalProvider';
import type { Backend } from '../../src/data/backend';

export function renderApp(
  path = '/',
  backend: Backend = new LocalBackend(localStorage, `t-${Math.random()}`),
) {
  const user = userEvent.setup();
  const utils = render(
    <JournalProvider backend={backend}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </JournalProvider>,
  );
  return { user, backend, ...utils };
}
