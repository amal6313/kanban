"""Run the backend unit tests for the on-save hook in run-backend-tests-on-save.json.

Prints a short result for the agent. Always exits 0 so a failing test never blocks a save or starts a new agent turn.
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[2] / "backend"
MAX_CHARS = 3000


def main() -> None:
    if not (BACKEND / "tests").is_dir():
        print("Unit tests: backend/tests does not exist, nothing to run.")
        return
    try:
        result = subprocess.run(
            [sys.executable, "-m", "pytest", "tests", "-q", "--tb=short", "-p", "no:cacheprovider"],
            cwd=BACKEND,
            capture_output=True,
            text=True,
            timeout=100,
        )
    except subprocess.TimeoutExpired:
        print("Unit tests: timed out after 100 seconds.")
        return
    output = (result.stdout + result.stderr).strip()
    if "No module named pytest" in output:
        print("Unit tests: pytest is not installed. Run: pip install -r backend/requirements-dev.txt")
        return
    status = "PASSED" if result.returncode == 0 else f"FAILED (pytest exit code {result.returncode})"
    print(f"Unit tests {status}")
    print(output[-MAX_CHARS:])


if __name__ == "__main__":
    main()
