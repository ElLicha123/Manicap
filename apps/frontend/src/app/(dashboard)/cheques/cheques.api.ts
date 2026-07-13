import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import type { Paginated, EstadoCheque, OrigenCheque, UpdateChequeEstadoInput } from '@manicap/shared';
import { apiFetch } from '@/lib/api/client';
import { toQueryString } from '@/lib/api/query';

export interface ChequeRow {
  id: string;
  numero: string;
  banco: string | null;
  importe: string;
  estado: EstadoCheque;
  origen: OrigenCheque;
  fechaVencimiento: string | null;
  businessEntity: { razonSocial: string } | null;
}

export function useCheques(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['cheques', params],
    queryFn: () => apiFetch<Paginated<ChequeRow>>(`/cheques${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}

/** Cheques en cartera (para endosar en un pago). */
export function useChequesEnCartera(enabled: boolean) {
  return useQuery({
    queryKey: ['cheques', 'cartera'],
    queryFn: async () =>
      (await apiFetch<Paginated<ChequeRow>>('/cheques?estado=EN_CARTERA&pageSize=100')).data,
    enabled,
  });
}

export function useUpdateChequeEstado() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, estado }: { id: string } & UpdateChequeEstadoInput) =>
      apiFetch<ChequeRow>(`/cheques/${id}/estado`, {
        method: 'PATCH',
        body: JSON.stringify({ estado }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cheques'] }),
  });
}
