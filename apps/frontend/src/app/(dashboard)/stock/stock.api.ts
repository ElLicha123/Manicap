import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import type { Paginated, MovimientoStockInput, TipoMovimientoStock } from '@manicap/shared';
import { apiFetch } from '@/lib/api/client';
import { toQueryString } from '@/lib/api/query';

export interface ExistenciaRow {
  id: string;
  codigo: string;
  nombre: string;
  unidadMedida: string;
  stock: string;
  stockMinimo: string;
  bajoStock: boolean;
}

export interface MovimientoRow {
  id: string;
  fecha: string;
  tipo: TipoMovimientoStock;
  cantidad: string;
  stockResultante: string;
  descripcion: string;
}

export interface KardexResponse extends Paginated<MovimientoRow> {
  product: { id: string; codigo: string; nombre: string; stock: string };
}

export function useExistencias(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['stock', params],
    queryFn: () => apiFetch<Paginated<ExistenciaRow>>(`/stock${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useKardex(productId: string, params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['stock', 'kardex', productId, params],
    queryFn: () => apiFetch<KardexResponse>(`/stock/${productId}/movimientos${toQueryString(params)}`),
  });
}

export function useMovimientoManual() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: MovimientoStockInput) =>
      apiFetch<MovimientoRow>('/stock/movimientos', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stock'] }),
  });
}
