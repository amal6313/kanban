# Implementation Plan

- [ ] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Missing Auth Dependencies Import Failure
  - **IMPORTANT**: Write this property-based test BEFORE implementing the fix
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: Scope the property to the concrete failing case - the current `requirements.txt` missing `python-jose` and `passlib`
  - Create test file `backend/tests/test_bug_condition.py`
  - Test that importing `jose` (`from jose import JWTError, jwt`) succeeds
  - Test that importing `passlib.context` (`from passlib.context import CryptContext`) succeeds
  - Test that importing `app.auth.utils` succeeds without `ModuleNotFoundError`
  - Test that `hash_password("test")` returns a valid bcrypt hash string
  - Test that `create_access_token({"sub": "user@test.com"})` returns a decodable JWT
  - Bug Condition: `isBugCondition(X)` returns true when `"python-jose" NOT IN X.packages` OR `"passlib" NOT IN X.packages`
  - Expected Behavior: After fix, `jose` and `passlib.context` are importable and auth utilities function correctly
  - Run test on UNFIXED code - expect FAILURE (`ModuleNotFoundError` for `jose` or `passlib`)
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Document counterexamples found (e.g., `ModuleNotFoundError: No module named 'jose'`)
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 1.1, 1.2, 1.3_

- [ ] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Existing Dependencies Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Create test file `backend/tests/test_preservation.py`
  - Observe: current `requirements.txt` contains `fastapi==0.115.6`, `uvicorn[standard]==0.34.0`, `sqlalchemy==2.0.36`, `psycopg2-binary==2.9.10`, `pydantic==2.10.3`
  - Observe: these packages install successfully and are importable on unfixed code
  - Write property-based test: parse `requirements.txt` and assert all original dependencies are present at their exact pinned versions
  - Write property-based test: for all existing dependencies, verify no version string has been modified
  - Write test: verify `pip check` reports no broken dependencies among existing packages
  - Write test: verify task-related imports (`from app.models.task import Task`, `from app.schemas.task import TaskCreate`) still work
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3_

- [ ] 3. Fix for missing auth dependencies in requirements.txt

  - [x] 3.1 Implement the fix
    - Add `python-jose[cryptography]==3.3.0` to `backend/requirements.txt`
    - Add `passlib[bcrypt]==1.7.4` to `backend/requirements.txt`
    - Append both lines after the existing dependencies
    - Verify the file now contains all 7 pinned dependencies
    - _Bug_Condition: isBugCondition(X) where ("python-jose" NOT IN X.packages) OR ("passlib" NOT IN X.packages)_
    - _Expected_Behavior: After pip install, `jose` and `passlib.context` are importable and FastAPI app starts successfully_
    - _Preservation: Existing dependencies (fastapi==0.115.6, uvicorn[standard]==0.34.0, sqlalchemy==2.0.36, psycopg2-binary==2.9.10, pydantic==2.10.3) remain at their pinned versions with no conflicts_
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3_

  - [ ] 3.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Auth Dependencies Importable After Fix
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior (imports succeed, auth utilities work)
    - When this test passes, it confirms the expected behavior is satisfied
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed - `jose` and `passlib` are now importable)
    - _Requirements: 2.1, 2.2, 2.3_

  - [ ] 3.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Existing Dependencies Unchanged
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Run preservation property tests from step 2
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions - existing deps at same versions, no conflicts)
    - Confirm all tests still pass after fix (no regressions)

- [ ] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
