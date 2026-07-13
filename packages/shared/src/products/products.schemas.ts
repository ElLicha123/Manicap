import { z } from 'zod';
import { UnidadMedida } from '../common/enums.js';

const baseFields = {
  codigo: z.string().trim().min(1, 'El codigo es requerido'),
  nombre: z.string().trim().min(1, 'El nombre es requerido'),
  descripcion: z.string().trim().optional(),
  unidadMedida: z.nativeEnum(UnidadMedida),
  // Montos: se aceptan como numero; en la DB son Decimal (sin perdida de precision).
  precioUnitario: z.coerce.number().nonnegative('El precio no puede ser negativo'),
  alicuotaIva: z.coerce.number().min(0).max(100),
  // Campos del documento original (opcionales en el MVP).
  rnpa: z.string().trim().optional(),
  codigoBarras: z.string().trim().optional(),
  valorNutricional: z.record(z.unknown()).optional(),
  // Stock minimo para alertas (Fase 14). El stock actual se maneja por movimientos.
  stockMinimo: z.coerce.number().nonnegative().optional(),
};

export const createProductSchema = z.object({
  ...baseFields,
  alicuotaIva: z.coerce.number().min(0).max(100).default(21),
  activo: z.boolean().default(true),
});
export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = z
  .object({ ...baseFields, activo: z.boolean() })
  .partial();
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
