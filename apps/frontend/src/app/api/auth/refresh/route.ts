import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_URL, COOKIE_REFRESH } from '@/lib/config';
import { clearRefreshCookie, fetchMe, setRefreshCookie } from '@/lib/auth/bff';

/** Refresh: rota el refresh token (cookie) y devuelve un access nuevo + user. */
export async function POST() {
  const jar = await cookies();
  const refreshToken = jar.get(COOKIE_REFRESH)?.value;
  if (!refreshToken) {
    return NextResponse.json({ message: 'Sin sesion' }, { status: 401 });
  }

  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    cache: 'no-store',
  });

  if (!res.ok) {
    await clearRefreshCookie();
    return NextResponse.json({ message: 'Sesion expirada' }, { status: 401 });
  }

  const { accessToken, refreshToken: newRefresh } = (await res.json()) as {
    accessToken: string;
    refreshToken: string;
  };
  await setRefreshCookie(newRefresh);
  const user = await fetchMe(accessToken);
  return NextResponse.json({ accessToken, user });
}
