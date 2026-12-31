#!/usr/bin/env bash
# Runs every time the dev container starts: launch the backend and frontend in the background.
# PostgreSQL is a separate compose service and is already healthy by now.
set -euo pipefail

cd /workspaces/minikanban
LOG_DIR=/tmp/minikanban
mkdir -p "$LOG_DIR"

is_listening() {
  (echo > "/dev/tcp/127.0.0.1/$1") >/dev/null 2>&1
}

if ! is_listening 8000; then
  (cd backend && nohup python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload \
    > "$LOG_DIR/backend.log" 2>&1 &)
fi

if ! is_listening 3000; then
  (cd frontend && BROWSER=none PORT=3000 nohup npm start \
    > "$LOG_DIR/frontend.log" 2>&1 &)
fi

echo "Backend: http://localhost:8000 (log: $LOG_DIR/backend.log)"
echo "Frontend: http://localhost:3000 (log: $LOG_DIR/frontend.log)"
