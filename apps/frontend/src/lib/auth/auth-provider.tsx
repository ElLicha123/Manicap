'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { AuthenticatedUser } from '@manicap/shared';
import { tokenStore } from '@/lib/api/token-store';

type Status = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  user: AuthenticatedUser | null;
  status: Status;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (code: string) => boolean;
}

interface SessionResponse {
  accessToken: string;
  user: AuthenticatedUser | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const router = useRouter();
  const bootstrapped = useRef(false);

  // Refresca la sesion contra el BFF; actualiza token (memoria) y user.
  const doRefresh = async (): Promise<string | null> => {
    const res = await fetch('/api/auth/refresh', { method: 'POST' });
    if (!res.ok) {
      tokenStore.set(null);
      setUser(null);
      setStatus('unauthenticated');
      return null;
    }
    const data = (await res.json()) as SessionResponse;
    tokenStore.set(data.accessToken);
    setUser(data.user);
    setStatus('authenticated');
    return data.accessToken;
  };

  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;
    // El apiFetch usa este handler ante un 401.
    tokenStore.setRefreshHandler(doRefresh);
    // Bootstrap: intenta recuperar la sesion desde la cookie httpOnly.
    void doRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email: string, password: string): Promise<void> => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = (await res.json().catch(() => ({}))) as SessionResponse & {
      message?: string | string[];
    };
    if (!res.ok) {
      const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
      throw new Error(msg ?? 'No se pudo iniciar sesion');
    }
    tokenStore.set(data.accessToken);
    setUser(data.user);
    setStatus('authenticated');
  };

  const logout = async (): Promise<void> => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    tokenStore.set(null);
    setUser(null);
    setStatus('unauthenticated');
    router.replace('/login');
  };

  const hasPermission = (code: string): boolean => !!user?.permissions.includes(code);

  return (
    <AuthContext.Provider value={{ user, status, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}

/** Hook util para condicionar UI por permiso. */
export function useHasPermission(code: string): boolean {
  return useAuth().hasPermission(code);
}
