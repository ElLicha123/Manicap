import { useQuery } from '@tanstack/react-query';
import type { Paginated } from '@manicap/shared';
import { apiFetch } from '@/lib/api/client';

export interface PuntoVentaOption {
  id: string;
  numero: number;
  nombre: string;
  activo: boolean;
}
export interface EntityOption {
  id: string;
  razonSocial: string;
}
export interface ProductOption {
  id: string;
  nombre: string;
  precioUnitario: string;
  alicuotaIva: string;
}

export function usePuntosVentaOptions() {
  return useQuery({
    queryKey: ['puntos-venta', 'options'],
    queryFn: async () =>
      (await apiFetch<Paginated<PuntoVentaOption>>('/puntos-venta?page=1&pageSize=100')).data,
    staleTime: 60_000,
  });
}

export function useEntityOptions(tipo: 'cliente' | 'proveedor') {
  return useQuery({
    queryKey: ['business-entities', 'options', tipo],
    queryFn: async () =>
      (
        await apiFetch<Paginated<EntityOption>>(
          `/business-entities?page=1&pageSize=100&tipo=${tipo}`,
        )
      ).data,
    staleTime: 30_000,
  });
}

export function useProductOptions() {
  return useQuery({
    queryKey: ['products', 'options'],
    queryFn: async () =>
      (await apiFetch<Paginated<ProductOption>>('/products?page=1&pageSize=200')).data,
    staleTime: 60_000,
  });
}
