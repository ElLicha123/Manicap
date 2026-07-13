import { z } from 'zod';
import { CondicionIva } from '../common/enums.js';
import { isValidCuit } from '../common/documento.js';

/** Datos fiscales de la empresa (registro unico / singleton). */
export const companySchema = z.object({
  razonSocial: z.string().trim().min(1, 'La razon social es requerida'),
  cuit: z.string().trim().refine(isValidCuit, 'CUIT invalido'),
  condicionIva: z.nativeEnum(CondicionIva),
  domicilio: z.string().trim().optional(),
  ingresosBrutos: z.string().trim().optional(),
  inicioActividades: z.coerce.date().optional(),
});
export type CompanyInput = z.infer<typeof companySchema>;

export const createPuntoVentaSchema = z.object({
  numero: z.coerce.number().int().positive('El numero debe ser positivo'),
  nombre: z.string().trim().min(1, 'El nombre es requerido'),
  activo: z.boolean().default(true),
});
export type CreatePuntoVentaInput = z.infer<typeof createPuntoVentaSchema>;

export const updatePuntoVentaSchema = createPuntoVentaSchema.partial();
export type UpdatePuntoVentaInput = z.infer<typeof updatePuntoVentaSchema>;
