import type { CreatePuntoVentaInput, UpdatePuntoVentaInput } from '@manicap/shared';
import { createCrudHooks } from '@/lib/api/use-crud';

export interface PuntoVentaRow {
  id: string;
  numero: number;
  nombre: string;
  activo: boolean;
}

export const puntosVentaHooks = createCrudHooks<
  PuntoVentaRow,
  CreatePuntoVentaInput,
  UpdatePuntoVentaInput
>('puntos-venta', 'puntos-venta');
