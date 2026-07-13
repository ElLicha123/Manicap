import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import type {
  Paginated,
  CreateCuentaInput,
  UpdateCuentaInput,
  CreateAsientoInput,
  TipoCuenta,
  OrigenAsiento,
} from '@manicap/shared';
import { apiFetch } from '@/lib/api/client';
import { toQueryString } from '@/lib/api/query';
import { createCrudHooks } from '@/lib/api/use-crud';

export interface CuentaRow {
  id: string;
  codigo: string;
  nombre: string;
  tipo: TipoCuenta;
  imputable: boolean;
}

export const cuentasHooks = createCrudHooks<CuentaRow, CreateCuentaInput, UpdateCuentaInput>(
  'cuentas-contables',
  'cuentas-contables',
);

export function useCuentaOptions() {
  return useQuery({
    queryKey: ['cuentas-contables', 'options'],
    queryFn: async () =>
      (await apiFetch<Paginated<CuentaRow>>('/cuentas-contables?page=1&pageSize=100')).data,
    staleTime: 60_000,
  });
}

export interface AsientoLineaRow {
  id: string;
  debe: string;
  haber: string;
  descripcion: string | null;
  cuenta: { id: string; codigo: string; nombre: string };
}
export interface AsientoRow {
  id: string;
  numero: number;
  fecha: string;
  descripcion: string;
  origen: OrigenAsiento;
  lineas: AsientoLineaRow[];
}

export function useAsientos(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['asientos', params],
    queryFn: () => apiFetch<Paginated<AsientoRow>>(`/asientos${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useCreateAsiento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAsientoInput) =>
      apiFetch<AsientoRow>('/asientos', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['asientos'] }),
  });
}

// ---- Reportes ----
export interface MayorResponse {
  cuenta: { codigo: string; nombre: string; tipo: string };
  saldoInicial: string;
  saldoFinal: string;
  movimientos: {
    asientoNumero: number;
    fecha: string;
    descripcion: string;
    debe: string;
    haber: string;
    saldo: string;
  }[];
}
export function useMayor(cuentaId: string, params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['contabilidad', 'mayor', cuentaId, params],
    queryFn: () => apiFetch<MayorResponse>(`/contabilidad/mayor/${cuentaId}${toQueryString(params)}`),
    enabled: !!cuentaId,
  });
}

export interface BalanceResponse {
  filas: { id: string; codigo: string; nombre: string; tipo: string; debe: string; haber: string; saldo: string }[];
  totalDebe: string;
  totalHaber: string;
}
export function useBalance() {
  return useQuery({
    queryKey: ['contabilidad', 'balance'],
    queryFn: () => apiFetch<BalanceResponse>('/contabilidad/balance'),
  });
}

export interface LibroIvaResponse {
  filas: {
    fecha: string;
    tipo: string;
    numero: number | null;
    numeroExterno: string | null;
    razonSocial: string;
    documento: string;
    neto: string;
    iva: string;
    total: string;
  }[];
  totalNeto: string;
  totalIva: string;
  totalTotal: string;
}
export function useLibroIva(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['contabilidad', 'libro-iva', params],
    queryFn: () => apiFetch<LibroIvaResponse>(`/contabilidad/libro-iva${toQueryString(params)}`),
  });
}
