#!/usr/bin/env bash
# Runs once when the dev container is created: install dependencies.
set -euo pipefail

cd /workspaces/minikanban

pip install --no-cache-dir -r backend/requirements-dev.txt

(cd frontend && npm ci)

(cd e2e && npm ci && npx playwright install --with-deps chromium)

echo "Dependencies installed. Set E2E_USER_EMAIL and E2E_USER_PASSWORD (see .env.example) before running the e2e tests."
