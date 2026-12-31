import { test, expect, credentials, login } from '../support/board';

// These tests start logged out.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('login', () => {
  test('login page has a red background', async ({ page }) => {
    await page.goto('/login');
    const form = page.locator('form');
    const root = form.locator('xpath=../..');
    await expect(root).toHaveCSS('background-color', 'rgb(239, 68, 68)');
    await expect(root).not.toHaveClass(/\bbg-gray-50\b/);
    await expect(form).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.getByRole('heading', { name: 'Log In' })).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log In' })).toBeEnabled();
  });

  test('board page background is not red', async ({ page }) => {
    const { email, password } = credentials();
    await login(page, email, password);
    await expect(page.getByRole('heading', { name: 'Mini Kanban Board' })).toBeVisible();
    await expect(page.locator('body')).not.toHaveCSS('background-color', 'rgb(239, 68, 68)');
    await expect(page.locator('#root > *').first()).not.toHaveCSS(
      'background-color',
      'rgb(239, 68, 68)',
    );
  });

  test('redirects an unauthenticated visitor to the login page', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Log In' })).toBeVisible();
  });

  test('asks for email and password when the form is empty', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Log In' }).click();
    await expect(page.getByText('Email is required.')).toBeVisible();
    await expect(page.getByText('Password is required.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('shows an error for a wrong password', async ({ page }) => {
    const { email } = credentials();
    await login(page, email, 'not-the-right-password');
    await expect(page.getByRole('alert')).toHaveText('Invalid email or password.');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('logs in, shows the board, and logs out', async ({ page }) => {
    const { email, password } = credentials();
    await login(page, email, password);
    await expect(page.getByRole('heading', { name: 'Mini Kanban Board' })).toBeVisible();
    await expect(page.getByText(/^Welcome,/)).toBeVisible();

    await page.getByRole('button', { name: 'Log Out' }).click();
    await expect(page).toHaveURL(/\/login$/);

    // The session is gone: the board is no longer reachable.
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
  });
});
