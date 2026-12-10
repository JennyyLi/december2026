import { expect, test, type Page } from '@playwright/test';

// Signs in with an email link through the local stack's Mailpit inbox.
const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';

async function latestLink(email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    const data = (await res.json()) as { messages?: { ID: string }[] };
    const id = data.messages?.[0]?.ID;
    if (id) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json()) as {
        HTML: string;
        Text: string;
      };
      const link =
        /href="([^"]+verify[^"]+)"/.exec(msg.HTML)?.[1] ?? /(http\S+verify\S+)/.exec(msg.Text)?.[1];
      if (link) return link.replace(/&amp;/g, '&');
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('No sign-in email arrived');
}

async function signIn(page: Page, email: string) {
  await page.goto('/');
  await expect(page).toHaveURL(/\/signin/);
  await page.getByLabel('Email address').fill(email);
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click();
  await expect(page.getByText('Check your inbox')).toBeVisible();
  await page.goto(await latestLink(email));
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
}

test.setTimeout(180_000);

test('sign up with an email link, fill in today, see it on another computer, then delete (quickstart 1, 2, 8, 9)', async ({
  page,
  browser,
}) => {
  const email = `e2e-${Date.now()}@example.test`;
  await signIn(page, email);
  await page.getByRole('switch', { name: 'Read the Bible' }).click();
  await page.getByRole('textbox', { name: 'One thing I am grateful for' }).fill('Friends');
  await expect(page.getByText('Saving…')).toHaveCount(0, { timeout: 5000 });

  // A second browser (another computer) signed in to the same account sees the same journal.
  // Sign-in links for one email are limited to one a minute (FR-021), so wait first.
  await page.waitForTimeout(61_000);
  const other = await (await browser.newContext()).newPage();
  await signIn(other, email);
  await expect(other.getByRole('switch', { name: 'Read the Bible' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(other.getByRole('textbox', { name: 'One thing I am grateful for' })).toHaveValue(
    'Friends',
  );

  // Offline: the answer is held and saved once back online (quickstart 7).
  await page.context().setOffline(true);
  await page.getByRole('switch', { name: 'Walked 5,000 steps' }).click();
  await expect(page.getByText('Not saved yet')).toBeVisible({ timeout: 10000 });
  await page.context().setOffline(false);
  await expect(page.getByText('Not saved yet')).toHaveCount(0, { timeout: 15000 });

  // A second link request straight away is refused (quickstart 8).
  const third = await (await browser.newContext()).newPage();
  await third.goto('/signin');
  await third.getByLabel('Email address').fill(email);
  await third.getByRole('button', { name: 'Email me a sign-in link' }).click();
  await expect(third.getByRole('alert')).toContainText(/wait/i);

  // Delete the account (quickstart 9).
  await page.getByRole('link', { name: 'Account' }).click();
  await page.getByRole('button', { name: 'Delete my account…' }).click();
  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByText('Your account has been deleted.')).toBeVisible();
});
