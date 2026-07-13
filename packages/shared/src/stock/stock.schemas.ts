import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination.js';

export const TipoMovimientoStock = {
  INGRESO: 'INGRESO',
  EGRESO: 'EGRESO',
  AJUSTE: 'AJUSTE', // fija el stock a un valor absoluto
} as const;
export type TipoMovimientoStock = (typeof TipoMovimientoStock)[keyof typeof TipoMovimientoStock];

export const tipoMovimientoStockLabels: Record<string, string> = {
  INGRESO: 'Ingreso',
  EGRESO: 'Egreso',
  AJUSTE: 'Ajuste',
};

/** Listado de existencias. */
export const stockQuerySchema = paginationQuerySchema.extend({
  soloBajoStock: z.coerce.boolean().optional(),
});
export type StockQuery = z.infer<typeof stockQuerySchema>;

/** Movimiento manual de stock (ingreso sin factura, egreso o ajuste). */
export const movimientoStockSchema = z.object({
  productId: z.string().min(1, 'Seleccione un producto'),
  tipo: z.nativeEnum(TipoMovimientoStock),
  cantidad: z.coerce.number().nonnegative('La cantidad no puede ser negativa'),
  descripcion: z.string().trim().min(1, 'Ingrese un motivo'),
  fecha: z.coerce.date().optional(),
});
export type MovimientoStockInput = z.infer<typeof movimientoStockSchema>;
