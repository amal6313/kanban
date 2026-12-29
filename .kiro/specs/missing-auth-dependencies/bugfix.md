# Bugfix Requirements Document

## Introduction

The backend container (`demo-kanban-backend`) fails to start because `backend/requirements.txt` does not include `python-jose[cryptography]` or `passlib[bcrypt]`. These packages are imported in `backend/app/auth/utils.py` for JWT token handling and password hashing. When Docker builds the image and installs dependencies from `requirements.txt`, these two packages are absent, causing an `ImportError` at container startup and making all API endpoints unreachable.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the backend Docker container starts THEN the system raises an `ImportError` for `jose` because `python-jose[cryptography]` is not listed in `requirements.txt`

1.2 WHEN the backend Docker container starts THEN the system raises an `ImportError` for `passlib.context` because `passlib[bcrypt]` is not listed in `requirements.txt`

1.3 WHEN either import fails at startup THEN the FastAPI application fails to load and all API endpoints become unreachable

### Expected Behavior (Correct)

2.1 WHEN the backend Docker container starts THEN the system SHALL successfully import `jose` because `python-jose[cryptography]==3.3.0` is installed from `requirements.txt`

2.2 WHEN the backend Docker container starts THEN the system SHALL successfully import `passlib.context` because `passlib[bcrypt]==1.7.4` is installed from `requirements.txt`

2.3 WHEN all dependencies are installed correctly THEN the FastAPI application SHALL load successfully and all API endpoints SHALL be reachable

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the backend container starts THEN the system SHALL CONTINUE TO use FastAPI 0.115.6, Uvicorn 0.34.0, SQLAlchemy 2.0.36, psycopg2-binary 2.9.10, and Pydantic 2.10.3 at their current pinned versions

3.2 WHEN the backend application loads THEN the existing task and auth routers SHALL CONTINUE TO register and respond normally

3.3 WHEN the Docker image is built THEN the existing `requirements.txt` dependencies SHALL CONTINUE TO install without version conflicts

---

## Bug Condition (Formal)

```pascal
FUNCTION isBugCondition(X)
  INPUT: X of type RequirementsFile
  OUTPUT: boolean

  // Returns true when required auth dependencies are missing
  RETURN ("python-jose" NOT IN X.packages) OR ("passlib" NOT IN X.packages)
END FUNCTION
```

```pascal
// Property: Fix Checking - Auth dependencies present
FOR ALL X WHERE isBugCondition(X) DO
  result ← installDependencies(X')
  ASSERT "jose" IS importable AND "passlib.context" IS importable AND app_starts_successfully(result)
END FOR
```

```pascal
// Property: Preservation Checking - Existing deps unchanged
FOR ALL X WHERE NOT isBugCondition(X) DO
  ASSERT installDependencies(X) = installDependencies(X')
END FOR
```
