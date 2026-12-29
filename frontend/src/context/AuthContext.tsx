import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
  decodeToken,
  isTokenValid,
} from '../utils/tokenStorage';
import { login as apiLogin, ApiError } from '../utils/authApi';

export interface AuthUser {
  sub: string;
  email?: string;
}

export type LoginResult =
  | { success: true }
  | { success: false; error: string };

export interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => void;
}

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function extractUser(accessToken: string): AuthUser | null {
  const payload = decodeToken(accessToken);
  if (!payload) {
    return null;
  }
  const user: AuthUser = { sub: payload.sub };
  if (typeof payload['email'] === 'string') {
    user.email = payload['email'] as string;
  }
  return user;
}

function initializeAuthState(): AuthState {
  const accessToken = getAccessToken();
  const refreshToken = getRefreshToken();

  // Req 3.5: If only one token key exists, treat as unauthenticated and remove the remaining key
  if ((accessToken && !refreshToken) || (!accessToken && refreshToken)) {
    clearTokens();
    return {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      accessToken: null,
      refreshToken: null,
    };
  }

  // No tokens at all
  if (!accessToken || !refreshToken) {
    return {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      accessToken: null,
      refreshToken: null,
    };
  }

  // Req 3.6: If stored access_token cannot be decoded as valid JWT, treat as unauthenticated
  const payload = decodeToken(accessToken);
  if (!payload) {
    clearTokens();
    return {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      accessToken: null,
      refreshToken: null,
    };
  }

  // Req 3.2: Validate expiration - if exp is not in the future, clear tokens
  if (!isTokenValid(accessToken)) {
    clearTokens();
    return {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      accessToken: null,
      refreshToken: null,
    };
  }

  // Token is valid - restore auth state
  const user = extractUser(accessToken);
  return {
    isAuthenticated: true,
    isLoading: false,
    user,
    accessToken,
    refreshToken,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(() => ({
    isAuthenticated: false,
    isLoading: true,
    user: null,
    accessToken: null,
    refreshToken: null,
  }));

  useEffect(() => {
    const initialState = initializeAuthState();
    setState(initialState);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    try {
      const response = await apiLogin({ email, password });
      setTokens(response.access_token, response.refresh_token);

      const user = extractUser(response.access_token);

      setState({
        isAuthenticated: true,
        isLoading: false,
        user,
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
      });

      return { success: true };
    } catch (error: unknown) {
      const apiError = error as ApiError;
      return { success: false, error: apiError.message || 'Login failed.' };
    }
  }, []);

  const logout = useCallback(() => {
    // Req 7.5: If token removal from storage fails, still clear authenticated state in memory
    try {
      clearTokens();
    } catch {
      // Storage failure is non-fatal - still clear in-memory state
    }

    setState({
      isAuthenticated: false,
      isLoading: false,
      user: null,
      accessToken: null,
      refreshToken: null,
    });
  }, []);

  const contextValue: AuthContextValue = {
    isAuthenticated: state.isAuthenticated,
    isLoading: state.isLoading,
    user: state.user,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
