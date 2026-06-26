import { useQuery } from '@tanstack/react-query';
import type { CreateRoleInput, UpdateRoleInput } from '@manicap/shared';
import { apiFetch } from '@/lib/api/client';
import { createCrudHooks } from '@/lib/api/use-crud';

export interface PermissionItem {
  id: string;
  code: string;
  description: string | null;
}

export interface RoleRow {
  id: string;
  name: string;
  description: string | null;
  permissions: { permission: PermissionItem }[];
}

export const rolesHooks = createCrudHooks<RoleRow, CreateRoleInput, UpdateRoleInput>(
  'roles',
  'roles',
);

/** Catalogo de permisos (para construir/editar roles). */
export function usePermissions() {
  return useQuery({
    queryKey: ['permissions'],
    queryFn: () => apiFetch<PermissionItem[]>('/permissions'),
    staleTime: 5 * 60_000,
  });
}
