import { execFileSync } from 'child_process';
import path from 'path';

export default async function globalSetup(): Promise<void> {
  if (!process.env.E2E_USER_EMAIL || !process.env.E2E_USER_PASSWORD) {
    throw new Error('Set E2E_USER_EMAIL and E2E_USER_PASSWORD before running the e2e tests (see .env.example).');
  }
  const python = process.env.PYTHON ?? 'python';
  execFileSync(python, [path.resolve(__dirname, 'seed_user.py')], {
    stdio: 'inherit',
    env: process.env,
  });
}
