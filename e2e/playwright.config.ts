import { defineConfig, devices } from '@playwright/test';
import path from 'path';
import { AUTH_FILE } from './support/paths';

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000';
const apiURL = process.env.E2E_API_URL ?? 'http://localhost:8000';
const backendDir = path.resolve(__dirname, '../backend');
const frontendDir = path.resolve(__dirname, '../frontend');
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  globalSetup: './support/global-setup.ts',
  // The board is shared state, so run one test at a time.
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      testIgnore: /auth\.setup\.ts/,
      use: { ...devices['Desktop Chrome'], storageState: AUTH_FILE },
      dependencies: ['setup'],
    },
  ],
  // Reuses servers that are already running (for example `docker compose up`).
  // Requires DATABASE_URL to point at a reachable PostgreSQL when it has to start the backend.
  webServer: [
    {
      command: 'python -m uvicorn app.main:app --port 8000',
      cwd: backendDir,
      url: `${apiURL}/api/health`,
      reuseExistingServer: !isCI,
      timeout: 60_000,
    },
    {
      command: 'npm start',
      cwd: frontendDir,
      url: baseURL,
      reuseExistingServer: !isCI,
      timeout: 180_000,
      env: {
        BROWSER: 'none',
        PORT: '3000',
        REACT_APP_API_URL: apiURL,
      },
    },
  ],
});
