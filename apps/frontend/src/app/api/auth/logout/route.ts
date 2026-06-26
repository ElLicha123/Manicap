import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_URL, COOKIE_REFRESH } from '@/lib/config';
import { clearRefreshCookie } from '@/lib/auth/bff';

/** Logout: revoca el refresh token en el backend y borra la cookie. */
export async function POST() {
  const jar = await cookies();
  const refreshToken = jar.get(COOKIE_REFRESH)?.value;
  if (refreshToken) {
    await fetch(`${API_URL}/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    }).catch(() => undefined);
  }
  await clearRefreshCookie();
  return NextResponse.json({ ok: true });
}
