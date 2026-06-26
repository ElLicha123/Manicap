import { cookies } from 'next/headers';
import { API_URL, COOKIE_REFRESH, REFRESH_MAX_AGE } from '@/lib/config';
import type { AuthenticatedUser } from '@manicap/shared';

/** Carga el usuario actual desde el backend usando un access token. */
export async function fetchMe(accessToken: string): Promise<AuthenticatedUser | null> {
  const res = await fetch(`${API_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });
  if (!res.ok) return null;
  return (await res.json()) as AuthenticatedUser;
}

/** Setea la cookie httpOnly del refresh token. */
export async function setRefreshCookie(refreshToken: string): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE_REFRESH, refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: REFRESH_MAX_AGE,
  });
}

/** Borra la cookie del refresh token. */
export async function clearRefreshCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_REFRESH);
}
