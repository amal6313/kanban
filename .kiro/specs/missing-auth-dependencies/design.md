# Missing Auth Dependencies Bugfix Design

## Overview

The backend Docker container fails to start because `backend/requirements.txt` is missing two packages that `backend/app/auth/utils.py` imports: `python-jose[cryptography]` for JWT token handling and `passlib[bcrypt]` for password hashing. The fix is to add these two pinned dependencies to `requirements.txt` so that `pip install` resolves them during the Docker build, allowing the application to start successfully.

## Glossary

- **Bug_Condition (C)**: The condition where `requirements.txt` is missing one or both auth dependencies (`python-jose[cryptography]`, `passlib[bcrypt]`), causing an `ImportError` at startup
- **Property (P)**: When both auth dependencies are present and installed, the backend application starts successfully and all modules import without error
- **Preservation**: Existing pinned dependencies (FastAPI, Uvicorn, SQLAlchemy, psycopg2-binary, Pydantic) remain at their current versions with no conflicts introduced
- **`auth/utils.py`**: The module in `backend/app/auth/` that provides JWT creation/verification and password hashing utilities
- **`requirements.txt`**: The pip dependency manifest installed during Docker image build via `pip install -r requirements.txt`

## Bug Details

### Bug Condition

The bug manifests when the Docker image is built and the backend container starts. During Python module import, `backend/app/auth/utils.py` executes `from jose import JWTError, jwt` and `from passlib.context import CryptContext`. Since neither `python-jose` nor `passlib` are listed in `requirements.txt`, `pip install` never installs them, and the import raises `ModuleNotFoundError` immediately on startup.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type RequirementsFile
  OUTPUT: boolean

  RETURN ("python-jose" NOT IN input.packages)
         OR ("passlib" NOT IN input.packages)
END FUNCTION
```

### Examples

- Container starts → `from jose import JWTError, jwt` fails with `ModuleNotFoundError: No module named 'jose'` → app crashes
- Container starts → `from passlib.context import CryptContext` fails with `ModuleNotFoundError: No module named 'passlib'` → app crashes
- If `jose` is somehow present but `passlib` is not, only the passlib import fails → app still crashes
- If both packages are installed (expected after fix) → imports succeed → FastAPI app loads → endpoints respond

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Existing dependencies (fastapi==0.115.6, uvicorn[standard]==0.34.0, sqlalchemy==2.0.36, psycopg2-binary==2.9.10, pydantic==2.10.3) must remain at their current pinned versions
- The Dockerfile build process (COPY requirements.txt, pip install, COPY app) must remain unchanged
- The task and auth router registration in `main.py` must continue to function normally
- Docker Compose service configuration (ports, volumes, depends_on) must remain unchanged

**Scope:**
All inputs that do NOT involve the auth dependency imports should be completely unaffected by this fix. This includes:
- Database connectivity and SQLAlchemy model loading
- Task CRUD endpoints and their schemas
- Uvicorn server configuration and hot-reload behavior
- Frontend-to-backend communication patterns

## Hypothesized Root Cause

Based on the bug description, the root cause is straightforward:

1. **Missing dependency declarations**: When `backend/app/auth/utils.py` was added (implementing JWT auth and password hashing), the corresponding packages were not added to `requirements.txt`. The developer likely had them installed locally but forgot to update the manifest.

2. **No transitive dependency resolution**: Neither `fastapi`, `sqlalchemy`, nor any other listed package pulls in `python-jose` or `passlib` as transitive dependencies, so they are completely absent from the installed environment.

3. **Eager import at startup**: FastAPI's router registration imports `auth/utils.py` at module load time, so the missing packages cause an immediate crash rather than a deferred failure.

## Correctness Properties

Property 1: Bug Condition - Auth Dependencies Importable After Fix

_For any_ `requirements.txt` where the bug condition holds (missing `python-jose` or `passlib`), the fixed `requirements.txt` SHALL include `python-jose[cryptography]==3.3.0` and `passlib[bcrypt]==1.7.4`, and after `pip install -r requirements.txt`, the modules `jose` and `passlib.context` SHALL be importable without error, and the FastAPI application SHALL start successfully.

**Validates: Requirements 2.1, 2.2, 2.3**

Property 2: Preservation - Existing Dependencies Unchanged

_For any_ dependency already present in `requirements.txt` before the fix, the fixed `requirements.txt` SHALL retain that dependency at the same pinned version, and `pip install` SHALL complete without version conflicts, preserving all existing functionality.

**Validates: Requirements 3.1, 3.2, 3.3**

## Fix Implementation

### Changes Required

**File**: `backend/requirements.txt`

**Specific Changes**:
1. **Add `python-jose[cryptography]==3.3.0`**: This provides the `jose` package with cryptographic backends needed for JWT encoding/decoding in `auth/utils.py`.

2. **Add `passlib[bcrypt]==1.7.4`**: This provides the `passlib.context.CryptContext` class with bcrypt support needed for password hashing in `auth/utils.py`.

3. **Placement**: Append both lines after the existing dependencies, maintaining alphabetical grouping or logical ordering (auth-related packages together).

4. **Version pinning**: Both versions are pinned exactly (not using `>=` or `~=`) per project conventions to ensure reproducible builds.

**Expected result after fix:**
```
fastapi==0.115.6
uvicorn[standard]==0.34.0
sqlalchemy==2.0.36
psycopg2-binary==2.9.10
pydantic==2.10.3
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
```

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, confirm the bug exists on unfixed code (imports fail), then verify the fix resolves it and preserves existing behavior.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm that the missing dependencies are the actual root cause.

**Test Plan**: Attempt to import `jose` and `passlib.context` in an environment with only the current `requirements.txt` installed. Observe the `ModuleNotFoundError`.

**Test Cases**:
1. **Import jose Test**: Run `python -c "from jose import JWTError, jwt"` in the container (will fail on unfixed code)
2. **Import passlib Test**: Run `python -c "from passlib.context import CryptContext"` in the container (will fail on unfixed code)
3. **App Startup Test**: Run `python -c "from app.auth.utils import hash_password"` to verify the full import chain fails (will fail on unfixed code)
4. **Uvicorn Startup Test**: Attempt `uvicorn app.main:app` and observe crash (will fail on unfixed code)

**Expected Counterexamples**:
- `ModuleNotFoundError: No module named 'jose'`
- `ModuleNotFoundError: No module named 'passlib'`
- Possible causes: packages not in `requirements.txt`, not installed via pip

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed requirements file produces a working environment.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := pip_install(fixed_requirements_txt)
  ASSERT "jose" IS importable
  ASSERT "passlib.context" IS importable
  ASSERT app_starts_successfully(result)
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold (existing dependencies), the fixed file produces the same installed packages at the same versions.

**Pseudocode:**
```
FOR ALL dep WHERE dep IN original_requirements DO
  ASSERT dep IN fixed_requirements
  ASSERT version(dep, fixed_requirements) == version(dep, original_requirements)
  ASSERT no_version_conflict(dep, new_packages)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It can generate various dependency resolution scenarios to verify no conflicts
- It catches edge cases where transitive dependencies might conflict
- It provides strong guarantees that existing packages remain unchanged

**Test Plan**: Observe that existing endpoints (task CRUD) work on unfixed code (they do until the auth import is triggered), then verify they continue to work after the fix.

**Test Cases**:
1. **Existing Package Versions Preserved**: Verify `pip freeze` shows identical versions for fastapi, uvicorn, sqlalchemy, psycopg2-binary, pydantic before and after fix
2. **No Conflict Test**: Verify `pip check` reports no broken dependencies after installing the fixed requirements
3. **Task Router Preservation**: Verify task CRUD endpoints respond normally after the fix

### Unit Tests

- Verify `from jose import JWTError, jwt` succeeds after fix
- Verify `from passlib.context import CryptContext` succeeds after fix
- Verify `hash_password("test")` returns a valid bcrypt hash
- Verify `create_access_token({"sub": "user@test.com"})` returns a valid JWT string

### Property-Based Tests

- Generate random valid JWT payloads and verify `create_access_token` produces decodable tokens
- Generate random passwords and verify `hash_password` / `verify_password` round-trip correctly
- Verify that adding the two new packages does not alter the resolved versions of existing packages across multiple pip resolution runs

### Integration Tests

- Build the Docker image with fixed `requirements.txt` and verify container starts
- Hit `/api/tasks` endpoint after container start to verify full application health
- Hit `/api/auth/register` and `/api/auth/login` endpoints to verify auth flow works end-to-end
