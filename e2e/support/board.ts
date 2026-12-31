import { test as base, expect, type Locator, type Page } from '@playwright/test';

export { expect };

export const COLUMNS = ['To Do', 'In Progress', 'Done'] as const;
export type ColumnName = (typeof COLUMNS)[number];

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8000';
const TITLE_PREFIX = 'e2e-';

export function credentials(): { email: string; password: string } {
  const email = process.env.E2E_USER_EMAIL;
  const password = process.env.E2E_USER_PASSWORD;
  if (!email || !password) {
    throw new Error('E2E_USER_EMAIL and E2E_USER_PASSWORD must be set (see .env.example).');
  }
  return { email, password };
}

/** The board is shared by every test, so each task gets a unique, recognizable title. */
export function uniqueTitle(label: string): string {
  return `${TITLE_PREFIX}${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

export function boardColumn(page: Page, name: ColumnName): Locator {
  return page.locator('.column').filter({ has: page.getByRole('heading', { name, level: 2 }) });
}

export function taskCard(column: Locator, title: string): Locator {
  return column.locator('.card').filter({ has: column.page().getByRole('heading', { name: title, level: 3, exact: true }) });
}

export async function addTask(page: Page, title: string, description = ''): Promise<void> {
  await page.getByLabel('Task title').fill(title);
  if (description) {
    await page.getByLabel('Task description').fill(description);
  }
  const created = page.waitForResponse(
    (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/tasks',
    { timeout: 10_000 },
  );
  await page.getByRole('button', { name: 'Add Task' }).click();
  // A server crash returns a 500 without CORS headers, so the browser exposes no response.
  const response = await created.catch(() => {
    throw new Error('POST /api/tasks returned no readable response. Check the backend log for a 500.');
  });
  expect(response.status(), 'POST /api/tasks should return 201').toBe(201);
}

export async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log In' }).click();
}

export const test = base.extend<{ cleanup: void }>({
  // Delete any e2e- tasks left behind, even when the test failed midway.
  cleanup: [
    async ({ request }, use) => {
      await use();
      const res = await request.get(`${API_URL}/api/tasks`);
      if (!res.ok()) return;
      const tasks: Array<{ id: number; title: string }> = await res.json();
      for (const task of tasks.filter((t) => t.title.startsWith(TITLE_PREFIX))) {
        await request.delete(`${API_URL}/api/tasks/${task.id}`);
      }
    },
    { auto: true },
  ],
});
