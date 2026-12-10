import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('fill in today, reload, and answers remain (quickstart 1)', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await page.getByRole('switch', { name: 'Read the Bible' }).click();
  await page.getByLabel('Good').check();
  await page.getByRole('textbox', { name: 'One thing I am grateful for' }).fill('Morning sun');
  await expect(page.getByText('1 of 3 goals complete')).toBeVisible();
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Read the Bible' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(page.getByLabel('Good')).toBeChecked();
  await expect(page.getByRole('textbox', { name: 'One thing I am grateful for' })).toHaveValue(
    'Morning sun',
  );
});

test('customise, change type, restore, and history (quickstart 4–6)', async ({ page }) => {
  await page.getByRole('switch', { name: 'Read the Bible' }).click();
  await page.getByRole('link', { name: 'Customise' }).click();

  await page.getByRole('button', { name: '+ Add field' }).click();
  await page.getByLabel('Name').fill('Breakfast');
  await page.getByLabel('Type').selectOption('multi_choice');
  await page.getByLabel('Option 1', { exact: true }).fill('Eggs');
  await page.getByLabel('Option 2', { exact: true }).fill('Toast');
  await page.getByRole('button', { name: '+ Add option' }).click();
  await page.getByLabel('Option 3', { exact: true }).fill('Fruit');
  await page.getByRole('button', { name: 'Add field', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit Breakfast' })).toBeVisible();

  await page.getByRole('button', { name: 'Edit Read the Bible' }).click();
  await expect(page.getByLabel('Name')).toHaveValue('Read the Bible');
  await page.getByLabel('Type').selectOption('single_choice');
  await page.getByLabel('Option 1', { exact: true }).fill('Morning');
  await page.getByLabel('Option 2', { exact: true }).fill('Evening');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Change type' }).click();
  await expect(page.getByRole('button', { name: 'Edit Read the Bible' })).toContainText(
    'Single choice',
  );

  await page.getByRole('button', { name: 'Remove Slept 8 hours' }).click();
  await page.getByRole('button', { name: 'Restore Slept 8 hours' }).click();
  await expect(page.getByRole('button', { name: 'Edit Slept 8 hours' })).toBeVisible();

  await page.getByRole('link', { name: 'Today' }).click();
  await expect(page.getByRole('heading', { name: 'Breakfast' })).toBeVisible();
  // Today's yes/no answer is kept as recorded after the type change.
  await expect(
    page.getByText('This answer was recorded before the field changed type'),
  ).toBeVisible();

  await page.getByRole('link', { name: 'History' }).click();
  await expect(page.getByRole('link', { name: /has an entry|all goals complete/ })).toBeVisible();
});

test('works with the keyboard only (quickstart 7)', async ({ page }) => {
  const toggle = page.getByRole('switch', { name: 'Walked 5,000 steps' });
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
});

test('narrow window has no sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  for (const path of ['/', '/customise', '/history', '/account']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
