import { z } from 'zod';
import { TipoRecibo, EstadoRecibo, MedioPago } from './recibos.enums.js';
import { paginationQuerySchema } from '../common/pagination.js';

/** Datos de un cheque nuevo (recibido en un cobro, o propio en un pago). */
export const chequeDataSchema = z.object({
  numero: z.string().trim().min(1, 'El numero de cheque es requerido'),
  banco: z.string().trim().optional(),
  fechaEmision: z.coerce.date().optional(),
  fechaVencimiento: z.coerce.date().optional(),
});

/**
 * Medio de pago de un recibo.
 * - EFECTIVO / TRANSFERENCIA: solo importe.
 * - CHEQUE en COBRO: datos del cheque recibido (`cheque`).
 * - CHEQUE en PAGO: `chequeId` para endosar uno en cartera, o `cheque` para uno propio.
 */
export const medioPagoSchema = z.object({
  medio: z.nativeEnum(MedioPago),
  importe: z.coerce.number().positive('El importe debe ser mayor a 0'),
  chequeId: z.string().optional(),
  cheque: chequeDataSchema.optional(),
});
export type MedioPagoInput = z.infer<typeof medioPagoSchema>;

export const reciboImputacionSchema = z.object({
  comprobanteId: z.string().min(1),
  importe: z.coerce.number().positive(),
});

export const createReciboSchema = z
  .object({
    tipo: z.nativeEnum(TipoRecibo),
    fecha: z.coerce.date(),
    businessEntityId: z.string().min(1, 'Seleccione un cliente/proveedor'),
    observaciones: z.string().trim().optional(),
    medios: z.array(medioPagoSchema).min(1, 'Agregue al menos un medio de pago'),
    imputaciones: z.array(reciboImputacionSchema).optional(),
  })
  .superRefine((data, ctx) => {
    data.medios.forEach((m, i) => {
      if (m.medio === MedioPago.CHEQUE && !m.chequeId && !m.cheque) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Indique un cheque (nuevo o de cartera)',
          path: ['medios', i, 'cheque'],
        });
      }
    });
  });
export type CreateReciboInput = z.infer<typeof createReciboSchema>;

export const anularReciboSchema = z.object({ motivo: z.string().trim().optional() });
export type AnularReciboInput = z.infer<typeof anularReciboSchema>;

export const reciboQuerySchema = paginationQuerySchema.extend({
  tipo: z.nativeEnum(TipoRecibo).optional(),
  estado: z.nativeEnum(EstadoRecibo).optional(),
  businessEntityId: z.string().optional(),
  desde: z.coerce.date().optional(),
  hasta: z.coerce.date().optional(),
});
export type ReciboQuery = z.infer<typeof reciboQuerySchema>;
