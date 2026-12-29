export interface LoginCredentials {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface ApiError {
  message: string;
}

interface ValidationError {
  loc: (string | number)[];
  msg: string;
  type: string;
}

const API_BASE_URL = process.env.REACT_APP_API_URL || '';
const REQUEST_TIMEOUT_MS = 10000;

export async function login(credentials: LoginCredentials): Promise<TokenResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data: TokenResponse = await response.json();
      return data;
    }

    const errorBody = await response.json().catch(() => null);

    if (response.status === 401) {
      const message =
        errorBody && typeof errorBody.detail === 'string'
          ? errorBody.detail
          : 'Invalid email or password.';
      throw createApiError(message);
    }

    if (response.status === 422) {
      if (errorBody && Array.isArray(errorBody.detail)) {
        const validationErrors: ValidationError[] = errorBody.detail;
        const message = validationErrors
          .map((err) => err.msg)
          .join('; ');
        throw createApiError(message);
      }
      const message =
        errorBody && typeof errorBody.detail === 'string'
          ? errorBody.detail
          : 'Validation error.';
      throw createApiError(message);
    }

    throw createApiError('Something went wrong. Please try again later.');
  } catch (error: unknown) {
    clearTimeout(timeoutId);

    if (isApiError(error)) {
      throw error;
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw createApiError('Request timed out. Please try again.');
    }

    if (error instanceof TypeError) {
      throw createApiError('Unable to reach the server. Please try again later.');
    }

    throw createApiError('Something went wrong. Please try again later.');
  }
}

function createApiError(message: string): ApiError {
  return { message };
}

function isApiError(error: unknown): error is ApiError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    Object.keys(error).length === 1
  );
}
