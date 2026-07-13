import { z } from 'zod';
import { EstadoCheque, OrigenCheque } from '../recibos/recibos.enums.js';
import { paginationQuerySchema } from '../common/pagination.js';

export const chequeQuerySchema = paginationQuerySchema.extend({
  estado: z.nativeEnum(EstadoCheque).optional(),
  origen: z.nativeEnum(OrigenCheque).optional(),
});
export type ChequeQuery = z.infer<typeof chequeQuerySchema>;

/** Cambio manual de estado (depositar / marcar rechazado). */
export const updateChequeEstadoSchema = z.object({
  estado: z.nativeEnum(EstadoCheque),
});
export type UpdateChequeEstadoInput = z.infer<typeof updateChequeEstadoSchema>;
