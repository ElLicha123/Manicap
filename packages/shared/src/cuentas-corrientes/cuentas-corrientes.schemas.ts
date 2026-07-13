import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination.js';

/** Listado resumen: terceros con su saldo. Filtra por rol comercial. */
export const ccResumenQuerySchema = paginationQuerySchema.extend({
  tipo: z.enum(['cliente', 'proveedor']).optional(),
});
export type CcResumenQuery = z.infer<typeof ccResumenQuerySchema>;

/** Extracto de un tercero: rango de fechas opcional. */
export const ccMovimientosQuerySchema = z.object({
  desde: z.coerce.date().optional(),
  hasta: z.coerce.date().optional(),
});
export type CcMovimientosQuery = z.infer<typeof ccMovimientosQuerySchema>;

/** Fila de resumen (tercero + saldo). */
export interface CcResumenItem {
  id: string;
  razonSocial: string;
  esCliente: boolean;
  esProveedor: boolean;
  saldo: string; // Decimal serializado (Σ debe - Σ haber)
}

/** Movimiento de cuenta corriente con saldo acumulado. */
export interface CcMovimiento {
  id: string;
  fecha: string;
  descripcion: string;
  comprobanteId: string | null;
  debe: string;
  haber: string;
  saldo: string; // acumulado hasta este movimiento
}

/** Respuesta del extracto. */
export interface CcExtracto {
  saldoInicial: string;
  saldoFinal: string;
  movimientos: CcMovimiento[];
}
