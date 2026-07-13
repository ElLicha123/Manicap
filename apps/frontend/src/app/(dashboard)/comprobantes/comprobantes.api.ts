import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import type {
  Paginated,
  CreateComprobanteInput,
  TipoComprobante,
  ClaseComprobante,
  EstadoComprobante,
} from '@manicap/shared';
import { apiFetch } from '@/lib/api/client';
import { toQueryString } from '@/lib/api/query';

export interface ComprobanteRow {
  id: string;
  tipo: TipoComprobante;
  clase: ClaseComprobante;
  estado: EstadoComprobante;
  numero: number | null;
  numeroExterno: string | null;
  fecha: string;
  total: string;
  businessEntity: { id: string; razonSocial: string };
  puntoDeVenta: { numero: number } | null;
}

export interface ComprobanteItemRow {
  id: string;
  descripcion: string;
  cantidad: string;
  precioUnitario: string;
  alicuotaIva: string;
  subtotal: string;
  ivaImporte: string;
  total: string;
}

export interface ComprobanteDetail extends Omit<ComprobanteRow, 'businessEntity'> {
  subtotal: string;
  iva: string;
  observaciones: string | null;
  motivoAnulacion: string | null;
  businessEntity: {
    id: string;
    razonSocial: string;
    tipoDocumento: string;
    numeroDocumento: string;
    condicionIva: string;
  };
  items: ComprobanteItemRow[];
  remitoViaje: { transportista: string | null; patente: string | null; destino: string | null } | null;
}

export function useComprobantes(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['comprobantes', params],
    queryFn: () => apiFetch<Paginated<ComprobanteRow>>(`/comprobantes${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useComprobante(id: string | null) {
  return useQuery({
    queryKey: ['comprobantes', 'one', id],
    queryFn: () => apiFetch<ComprobanteDetail>(`/comprobantes/${id}`),
    enabled: !!id,
  });
}

export function useCreateComprobante() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateComprobanteInput) =>
      apiFetch<ComprobanteDetail>('/comprobantes', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comprobantes'] }),
  });
}

export function useAnularComprobante() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, motivo }: { id: string; motivo?: string }) =>
      apiFetch<ComprobanteDetail>(`/comprobantes/${id}/anular`, {
        method: 'POST',
        body: JSON.stringify({ motivo }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comprobantes'] }),
  });
}
