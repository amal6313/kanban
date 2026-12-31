import { test as setup, expect } from '@playwright/test';
import { AUTH_FILE } from '../support/paths';
import { credentials, login } from '../support/board';

setup('log in and save the session', async ({ page }) => {
  const { email, password } = credentials();
  await login(page, email, password);
  await expect(page.getByRole('heading', { name: 'Mini Kanban Board' })).toBeVisible();
  await page.context().storageState({ path: AUTH_FILE });
});
