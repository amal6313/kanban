import { test, expect, COLUMNS, addTask, boardColumn, taskCard, uniqueTitle } from '../support/board';

test.describe('board', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Mini Kanban Board' })).toBeVisible();
  });

  test('shows the three columns', async ({ page }) => {
    for (const name of COLUMNS) {
      await expect(boardColumn(page, name)).toBeVisible();
    }
  });

  test('adds a task to To Do and clears the form', async ({ page }) => {
    const title = uniqueTitle('add');
    await addTask(page, title, 'written by Playwright');

    const todo = boardColumn(page, 'To Do');
    const card = taskCard(todo, title);
    await expect(card).toBeVisible();
    await expect(card.getByText('written by Playwright')).toBeVisible();
    await expect(page.getByLabel('Task title')).toHaveValue('');
    await expect(page.getByLabel('Task description')).toHaveValue('');
  });

  test('does not submit a task without a title', async ({ page }) => {
    let posted = false;
    page.on('request', (r) => {
      if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/tasks') posted = true;
    });
    await page.getByRole('button', { name: 'Add Task' }).click();
    const missing = await page
      .getByLabel('Task title')
      .evaluate((el) => (el as HTMLInputElement).validity.valueMissing);
    expect(missing).toBe(true);
    expect(posted).toBe(false);
  });

  test('moves a task forward through every column and back', async ({ page }) => {
    const title = uniqueTitle('move');
    await addTask(page, title);

    const todo = boardColumn(page, 'To Do');
    const inProgress = boardColumn(page, 'In Progress');
    const done = boardColumn(page, 'Done');

    await expect(taskCard(todo, title)).toBeVisible();
    await expect(taskCard(todo, title).getByRole('button', { name: /Move Back/ })).toHaveCount(0);

    await taskCard(todo, title).getByRole('button', { name: /Move Forward/ }).click();
    await expect(taskCard(inProgress, title)).toBeVisible();
    await expect(taskCard(todo, title)).toHaveCount(0);

    await taskCard(inProgress, title).getByRole('button', { name: /Move Forward/ }).click();
    await expect(taskCard(done, title)).toBeVisible();
    await expect(taskCard(inProgress, title)).toHaveCount(0);
    await expect(taskCard(done, title).getByRole('button', { name: /Move Forward/ })).toHaveCount(0);

    await taskCard(done, title).getByRole('button', { name: /Move Back/ }).click();
    await expect(taskCard(inProgress, title)).toBeVisible();
    await expect(taskCard(done, title)).toHaveCount(0);

    await taskCard(inProgress, title).getByRole('button', { name: /Move Back/ }).click();
    await expect(taskCard(todo, title)).toBeVisible();
  });

  test('keeps a moved task in its column after a reload', async ({ page }) => {
    const title = uniqueTitle('persist');
    await addTask(page, title);
    await taskCard(boardColumn(page, 'To Do'), title).getByRole('button', { name: /Move Forward/ }).click();
    await expect(taskCard(boardColumn(page, 'In Progress'), title)).toBeVisible();

    await page.reload();
    await expect(taskCard(boardColumn(page, 'In Progress'), title)).toBeVisible();
  });

  test('deletes a task', async ({ page }) => {
    const title = uniqueTitle('delete');
    await addTask(page, title);

    const todo = boardColumn(page, 'To Do');
    await expect(taskCard(todo, title)).toBeVisible();
    await taskCard(todo, title).getByRole('button', { name: 'Delete' }).click();
    await expect(taskCard(todo, title)).toHaveCount(0);

    await page.reload();
    await expect(taskCard(boardColumn(page, 'To Do'), title)).toHaveCount(0);
  });

  test('task cards have an orange background', async ({ page }) => {
    const title = uniqueTitle('orange');
    await addTask(page, title, 'orange card description');

    const orange = 'rgb(255, 165, 0)';
    const todo = boardColumn(page, 'To Do');
    const card = taskCard(todo, title);
    await expect(card).toHaveCSS('background-color', orange);
    await expect(card.getByText('orange card description')).toHaveCSS('color', 'rgb(51, 51, 51)');
    await expect(card.getByRole('heading', { name: title, level: 3 })).toBeVisible();

    // Buttons keep their colors.
    await expect(card.getByRole('button', { name: /Move Forward/ })).toHaveCSS('background-color', 'rgb(52, 152, 219)');
    await expect(card.getByRole('button', { name: 'Delete' })).toHaveCSS('background-color', 'rgb(231, 76, 60)');

    // Column and page backgrounds are unchanged.
    await expect(todo).toHaveCSS('background-color', 'rgb(232, 236, 241)');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(245, 247, 250)');

    await card.getByRole('button', { name: /Move Forward/ }).click();
    const inProgress = boardColumn(page, 'In Progress');
    await expect(taskCard(inProgress, title)).toHaveCSS('background-color', orange);
    await expect(taskCard(inProgress, title).getByRole('button', { name: /Move Back/ })).toHaveCSS('background-color', 'rgb(52, 152, 219)');

    await taskCard(inProgress, title).getByRole('button', { name: /Move Forward/ }).click();
    const done = boardColumn(page, 'Done');
    await expect(taskCard(done, title)).toHaveCSS('background-color', orange);
    await expect(taskCard(done, title).getByText('orange card description')).toHaveCSS('color', 'rgb(51, 51, 51)');
  });
});
