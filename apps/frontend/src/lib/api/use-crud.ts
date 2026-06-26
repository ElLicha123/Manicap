import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import type { Paginated } from '@manicap/shared';
import { apiFetch } from './client';
import { toQueryString } from './query';

/**
 * Factory de hooks CRUD para un recurso REST paginado del backend.
 * `base` es el path (ej: 'business-entities'); `key` la clave de cache.
 */
export function createCrudHooks<TItem, TCreate, TUpdate>(base: string, key: string) {
  const useList = (params: Record<string, unknown>) =>
    useQuery({
      queryKey: [key, params],
      queryFn: () => apiFetch<Paginated<TItem>>(`/${base}${toQueryString(params)}`),
      placeholderData: keepPreviousData,
    });

  const useCreate = () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (data: TCreate) =>
        apiFetch<TItem>(`/${base}`, { method: 'POST', body: JSON.stringify(data) }),
      onSuccess: () => qc.invalidateQueries({ queryKey: [key] }),
    });
  };

  const useUpdate = () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: ({ id, data }: { id: string; data: TUpdate }) =>
        apiFetch<TItem>(`/${base}/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
      onSuccess: () => qc.invalidateQueries({ queryKey: [key] }),
    });
  };

  const useRemove = () => {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (id: string) => apiFetch<void>(`/${base}/${id}`, { method: 'DELETE' }),
      onSuccess: () => qc.invalidateQueries({ queryKey: [key] }),
    });
  };

  return { useList, useCreate, useUpdate, useRemove };
}
