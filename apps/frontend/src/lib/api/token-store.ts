/**
 * Almacen del access token EN MEMORIA (no localStorage: evita exposicion a XSS).
 * El refresh token vive en una cookie httpOnly manejada por el BFF.
 * Deduplica refrescos concurrentes para que multiples 401 disparen uno solo.
 */
type RefreshHandler = () => Promise<string | null>;

let accessToken: string | null = null;
let refreshHandler: RefreshHandler | null = null;
let inFlight: Promise<string | null> | null = null;

export const tokenStore = {
  get: (): string | null => accessToken,
  set: (token: string | null): void => {
    accessToken = token;
  },
  setRefreshHandler: (fn: RefreshHandler): void => {
    refreshHandler = fn;
  },
  refresh: (): Promise<string | null> => {
    if (!refreshHandler) return Promise.resolve(null);
    if (!inFlight) {
      inFlight = refreshHandler().finally(() => {
        inFlight = null;
      });
    }
    return inFlight;
  },
};
