import { test, expect, credentials, login } from '../support/board';

// These tests start logged out.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('login', () => {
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
