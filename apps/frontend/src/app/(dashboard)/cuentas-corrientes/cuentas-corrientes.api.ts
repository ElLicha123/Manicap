import { useQuery, keepPreviousData } from '@tanstack/react-query';
import type { Paginated, CcResumenItem, CcExtracto } from '@manicap/shared';
import { apiFetch } from '@/lib/api/client';
import { toQueryString } from '@/lib/api/query';

export function useCcResumen(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['cuentas-corrientes', 'resumen', params],
    queryFn: () => apiFetch<Paginated<CcResumenItem>>(`/cuentas-corrientes${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useCcExtracto(id: string, params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['cuentas-corrientes', 'extracto', id, params],
    queryFn: () =>
      apiFetch<CcExtracto>(`/cuentas-corrientes/${id}/extracto${toQueryString(params)}`),
  });
}
