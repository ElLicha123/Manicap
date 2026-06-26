import { API_URL } from '@/lib/config';
import { tokenStore } from './token-store';

/** Error normalizado de la API (formato uniforme del backend). */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Cliente HTTP hacia el backend. Adjunta el access token, y ante un 401
 * intenta refrescar (una sola vez, deduplicado) y reintenta la peticion.
 */
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const request = (token: string | null): Promise<Response> =>
    fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

  let res = await request(tokenStore.get());

  if (res.status === 401) {
    const newToken = await tokenStore.refresh();
    if (newToken) res = await request(newToken);
  }

  if (res.status === 204) return undefined as T;

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const body = data as { message?: string | string[]; details?: unknown } | null;
    const rawMsg = body?.message ?? 'Ocurrio un error';
    const message = Array.isArray(rawMsg) ? rawMsg.join(', ') : rawMsg;
    throw new ApiError(res.status, message, body?.details);
  }
  return data as T;
}
