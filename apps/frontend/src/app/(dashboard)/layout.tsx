'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/auth-provider';
import { NAV_ITEMS } from '@/lib/nav';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, status, logout, hasPermission } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login');
  }, [status, router]);

  if (status !== 'authenticated' || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-green-700 border-t-transparent" />
      </div>
    );
  }

  const items = NAV_ITEMS.filter((i) => !i.permission || hasPermission(i.permission));

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 flex-col border-r border-gray-200 bg-white print:hidden">
        <div className="border-b border-gray-100 px-5 py-4">
          <p className="text-lg font-bold text-green-800">ERP Manicap</p>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {items.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'block rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active ? 'bg-green-50 text-green-800' : 'text-gray-700 hover:bg-gray-100',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-gray-100 p-3">
          <p className="truncate px-2 text-sm font-medium text-gray-900">{user.fullName}</p>
          <p className="truncate px-2 text-xs text-gray-500">{user.email}</p>
          <Button variant="secondary" size="sm" className="mt-2 w-full" onClick={() => void logout()}>
            Cerrar sesion
          </Button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-8">{children}</main>
    </div>
  );
}
