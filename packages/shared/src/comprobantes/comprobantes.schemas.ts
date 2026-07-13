import { z } from 'zod';
import { TipoComprobante, EstadoComprobante, ClaseComprobante } from './comprobantes.enums.js';
import { paginationQuerySchema } from '../common/pagination.js';

export const comprobanteItemSchema = z.object({
  productId: z.string().optional(),
  descripcion: z.string().trim().min(1, 'La descripcion es requerida'),
  cantidad: z.coerce.number().positive('La cantidad debe ser mayor a 0'),
  precioUnitario: z.coerce.number().nonnegative('El precio no puede ser negativo'),
  alicuotaIva: z.coerce.number().min(0).max(100).default(21),
});
export type ComprobanteItemInput = z.infer<typeof comprobanteItemSchema>;

export const remitoViajeSchema = z.object({
  transportista: z.string().trim().optional(),
  patente: z.string().trim().optional(),
  destino: z.string().trim().optional(),
});

export const createComprobanteSchema = z.object({
  tipo: z.nativeEnum(TipoComprobante),
  puntoDeVentaId: z.string().optional(),
  fecha: z.coerce.date(),
  businessEntityId: z.string().min(1, 'Seleccione un cliente/proveedor'),
  numeroExterno: z.string().trim().optional(),
  comprobanteAsociadoId: z.string().optional(),
  observaciones: z.string().trim().optional(),
  remitoViaje: remitoViajeSchema.optional(),
  items: z.array(comprobanteItemSchema).min(1, 'Agregue al menos un item'),
});
export type CreateComprobanteInput = z.infer<typeof createComprobanteSchema>;

export const anularComprobanteSchema = z.object({
  motivo: z.string().trim().optional(),
});
export type AnularComprobanteInput = z.infer<typeof anularComprobanteSchema>;

export const comprobanteQuerySchema = paginationQuerySchema.extend({
  tipo: z.nativeEnum(TipoComprobante).optional(),
  clase: z.nativeEnum(ClaseComprobante).optional(),
  estado: z.nativeEnum(EstadoComprobante).optional(),
  businessEntityId: z.string().optional(),
  desde: z.coerce.date().optional(),
  hasta: z.coerce.date().optional(),
});
export type ComprobanteQuery = z.infer<typeof comprobanteQuerySchema>;
