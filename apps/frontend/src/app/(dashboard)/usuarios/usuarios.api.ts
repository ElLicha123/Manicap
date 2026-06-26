import { useQuery } from '@tanstack/react-query';
import type { CreateUserInput, UpdateUserInput, Paginated } from '@manicap/shared';
import { apiFetch } from '@/lib/api/client';
import { createCrudHooks } from '@/lib/api/use-crud';

export interface UserRow {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  roles: { role: { id: string; name: string } }[];
}

interface RoleOption {
  id: string;
  name: string;
}

export const usuariosHooks = createCrudHooks<UserRow, CreateUserInput, UpdateUserInput>(
  'users',
  'users',
);

/** Roles disponibles para asignar a un usuario. */
export function useRoleOptions() {
  return useQuery({
    queryKey: ['roles', 'options'],
    queryFn: async () => {
      const res = await apiFetch<Paginated<RoleOption>>('/roles?page=1&pageSize=100');
      return res.data;
    },
    staleTime: 60_000,
  });
}
