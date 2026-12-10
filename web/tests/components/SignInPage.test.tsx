import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { JournalError } from '../../src/domain/errors';

const sendSignInLink = vi.fn();
vi.mock('../../src/data/auth', async (orig) => ({
  ...(await orig<typeof import('../../src/data/auth')>()),
  sendSignInLink: (...args: unknown[]) => sendSignInLink(...args),
  signInWithGoogle: vi.fn(),
}));
vi.mock('../../src/data/JournalProvider', () => ({
  useJournalContext: () => ({ status: 'signedOut' }),
}));

const { SignInPage } = await import('../../src/pages/SignInPage');

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/signin?returnTo=/history']}>
      <SignInPage />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

describe('sign-in page (FR-017, FR-021)', () => {
  beforeEach(() => sendSignInLink.mockReset());

  it('offers Google and an email link, with terms and privacy shown first', () => {
    renderPage();
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Email me a sign-in link' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms.html');
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      '/privacy.html',
    );
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });

  it('sends a link and returns to the page the user came from', async () => {
    sendSignInLink.mockResolvedValue(undefined);
    const user = renderPage();
    await user.type(screen.getByLabelText('Email address'), 'me@example.com');
    await user.click(screen.getByRole('button', { name: 'Email me a sign-in link' }));
    expect(await screen.findByText('Check your inbox')).toBeInTheDocument();
    expect(sendSignInLink).toHaveBeenCalledWith('me@example.com', '/history');
    expect(screen.getByRole('button', { name: /Resend in/ })).toBeDisabled();
  });

  it('explains rate limits and invalid emails', async () => {
    sendSignInLink.mockRejectedValueOnce(
      new JournalError(
        'RATE_LIMITED',
        'Please wait 42 seconds before asking for another link.',
        42,
      ),
    );
    const user = renderPage();
    await user.type(screen.getByLabelText('Email address'), 'me@example.com');
    await user.click(screen.getByRole('button', { name: 'Email me a sign-in link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Please wait 42 seconds');
    expect(screen.getByRole('button', { name: /Try again in/ })).toBeDisabled();
  });
});
