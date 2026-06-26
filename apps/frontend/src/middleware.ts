import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_REFRESH } from '@/lib/config';

const PUBLIC_PATHS = ['/login'];

/** Protege rutas: sin cookie de sesion -> /login; con sesion en /login -> /. */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = req.cookies.has(COOKIE_REFRESH);
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!hasSession && !isPublic) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('from', pathname);
    return NextResponse.redirect(url);
  }

  if (hasSession && isPublic) {
    const url = req.nextUrl.clone();
    url.pathname = '/';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Excluye los Route Handlers (/api/*), assets y estaticos.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
