import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch, tokenStorage } from '../lib/api';
import {
  checkIsB2BUser,
  type AuthResponse,
  type CurrentUser,
  type LoginRequest,
  type RegisterRequest,
} from '../types/auth';

interface AuthContextValue {
  user: CurrentUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isB2BUser: boolean;
  login: (payload: LoginRequest) => Promise<CurrentUser | null>;
  register: (payload: RegisterRequest) => Promise<CurrentUser | null>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<CurrentUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<CurrentUser | null> => {
    // Clean up any legacy demo key if present
    localStorage.removeItem('clipper_demo_user');

    const token = tokenStorage.getToken();
    if (!token) {
      setUser(null);
      return null;
    }

    try {
      const me = await apiFetch<CurrentUser>('/api/auth/me');
      setUser(me);
      return me;
    } catch {
      tokenStorage.clear();
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await refreshUser();
      setIsLoading(false);
    })();
  }, [refreshUser]);

  const login = useCallback(
    async (payload: LoginRequest): Promise<CurrentUser | null> => {
      const auth = await apiFetch<AuthResponse>(
        '/api/auth/login',
        { method: 'POST', body: JSON.stringify(payload) },
        false,
      );
      tokenStorage.setTokens(auth.token, auth.refreshToken);
      return await refreshUser();
    },
    [refreshUser],
  );

  const register = useCallback(
    async (payload: RegisterRequest): Promise<CurrentUser | null> => {
      // Backend RegisterDto limits PhoneNumber to 12 characters
      const normalizedDigits = payload.phoneNumber.replace(/\D/g, '');
      const safePhone =
        payload.phoneNumber.length <= 12
          ? payload.phoneNumber
          : (normalizedDigits.slice(0, 12) || payload.phoneNumber.slice(0, 12));

      const auth = await apiFetch<AuthResponse>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify({
            ...payload,
            phoneNumber: safePhone,
          }),
        },
        false,
      );

      if (auth.token && auth.refreshToken) {
        tokenStorage.setTokens(auth.token, auth.refreshToken);
        return await refreshUser();
      }

      // Backend RegisterAsync returns IsSuccess without JWT; log in automatically
      return await login({ email: payload.email, password: payload.password });
    },
    [login, refreshUser],
  );

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      if (refreshToken) {
        await apiFetch<void>('/api/auth/revoke', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        });
      }
    } catch {
      // ignore network errors on logout
    } finally {
      localStorage.removeItem('clipper_demo_user');
      tokenStorage.clear();
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: user !== null,
        isB2BUser: checkIsB2BUser(user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
