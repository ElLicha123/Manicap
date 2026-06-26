import { NextResponse } from 'next/server';
import { API_URL } from '@/lib/config';
import { fetchMe, setRefreshCookie } from '@/lib/auth/bff';

/** Login: llama al backend, guarda el refresh en cookie httpOnly y devuelve el access + user. */
export async function POST(req: Request) {
  const body = await req.json();
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) return NextResponse.json(data, { status: res.status });

  const { accessToken, refreshToken } = data as { accessToken: string; refreshToken: string };
  await setRefreshCookie(refreshToken);
  const user = await fetchMe(accessToken);
  return NextResponse.json({ accessToken, user });
}
