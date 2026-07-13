import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import type {
  Paginated,
  CreateReciboInput,
  TipoRecibo,
  EstadoRecibo,
  MedioPago,
} from '@manicap/shared';
import { apiFetch } from '@/lib/api/client';
import { toQueryString } from '@/lib/api/query';

export interface ReciboRow {
  id: string;
  tipo: TipoRecibo;
  estado: EstadoRecibo;
  numero: number;
  fecha: string;
  total: string;
  businessEntity: { id: string; razonSocial: string };
}

export interface ReciboDetail extends ReciboRow {
  observaciones: string | null;
  motivoAnulacion: string | null;
  medios: {
    id: string;
    medio: MedioPago;
    importe: string;
    cheque: { numero: string; banco: string | null } | null;
  }[];
}

export function useRecibos(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['recibos', params],
    queryFn: () => apiFetch<Paginated<ReciboRow>>(`/recibos${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useCreateRecibo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateReciboInput) =>
      apiFetch<ReciboDetail>('/recibos', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['recibos'] });
      qc.invalidateQueries({ queryKey: ['cuentas-corrientes'] });
      qc.invalidateQueries({ queryKey: ['cheques'] });
    },
  });
}

export function useAnularRecibo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, motivo }: { id: string; motivo?: string }) =>
      apiFetch<ReciboDetail>(`/recibos/${id}/anular`, {
        method: 'POST',
        body: JSON.stringify({ motivo }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['recibos'] });
      qc.invalidateQueries({ queryKey: ['cuentas-corrientes'] });
      qc.invalidateQueries({ queryKey: ['cheques'] });
    },
  });
}
