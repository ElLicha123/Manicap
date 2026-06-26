/** URL base del backend (incluye el prefijo /api). */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

/** Nombres de cookies de sesion (manejadas por los Route Handlers / BFF). */
export const COOKIE_REFRESH = 'mc_refresh';

/** Duraciones (segundos). */
export const REFRESH_MAX_AGE = 60 * 60 * 24 * 7; // 7 dias
