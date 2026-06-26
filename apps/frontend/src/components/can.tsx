'use client';

import type { ReactNode } from 'react';
import { useHasPermission } from '@/lib/auth/auth-provider';

/**
 * Muestra `children` solo si el usuario tiene el permiso indicado.
 * IMPORTANTE: esto es UX, no seguridad. La autorizacion real la hace el backend.
 */
export function Can({
  permission,
  children,
  fallback = null,
}: {
  permission: string;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return useHasPermission(permission) ? <>{children}</> : <>{fallback}</>;
}
