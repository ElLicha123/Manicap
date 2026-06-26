import { z } from 'zod';
import { CondicionIva, TipoDocumento } from '../common/enums.js';
import { isValidCuit, isValidDni } from '../common/documento.js';
import { paginationQuerySchema } from '../common/pagination.js';

/** Valida que numeroDocumento corresponda al tipoDocumento. */
function refineDocumento(
  tipo: TipoDocumento | undefined,
  numero: string | undefined,
  ctx: z.RefinementCtx,
) {
  if (!tipo || numero === undefined) return;
  const ok = tipo === TipoDocumento.DNI ? isValidDni(numero) : isValidCuit(numero);
  if (!ok) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `${tipo} invalido`,
      path: ['numeroDocumento'],
    });
  }
}

const baseFields = {
  razonSocial: z.string().trim().min(1, 'La razon social es requerida'),
  nombreFantasia: z.string().trim().optional(),
  tipoDocumento: z.nativeEnum(TipoDocumento),
  numeroDocumento: z.string().trim().min(1, 'El numero de documento es requerido'),
  condicionIva: z.nativeEnum(CondicionIva),
  email: z.string().email().optional().or(z.literal('')),
  telefono: z.string().trim().optional(),
  direccion: z.string().trim().optional(),
  localidad: z.string().trim().optional(),
  provincia: z.string().trim().optional(),
};

export const createBusinessEntitySchema = z
  .object({
    ...baseFields,
    esCliente: z.boolean().default(false),
    esProveedor: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (!data.esCliente && !data.esProveedor) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Debe marcarse como cliente y/o proveedor',
        path: ['esCliente'],
      });
    }
    refineDocumento(data.tipoDocumento, data.numeroDocumento, ctx);
  });
export type CreateBusinessEntityInput = z.infer<typeof createBusinessEntitySchema>;

export const updateBusinessEntitySchema = z
  .object({
    ...baseFields,
    esCliente: z.boolean(),
    esProveedor: z.boolean(),
  })
  .partial()
  .superRefine((data, ctx) => {
    if (data.esCliente === false && data.esProveedor === false) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Debe marcarse como cliente y/o proveedor',
        path: ['esCliente'],
      });
    }
    // Solo validamos el documento si vienen ambos campos.
    if (data.numeroDocumento !== undefined) {
      refineDocumento(data.tipoDocumento, data.numeroDocumento, ctx);
    }
  });
export type UpdateBusinessEntityInput = z.infer<typeof updateBusinessEntitySchema>;

/** Query de listado: paginacion + filtro por rol comercial. */
export const businessEntityQuerySchema = paginationQuerySchema.extend({
  tipo: z.enum(['cliente', 'proveedor']).optional(),
});
export type BusinessEntityQuery = z.infer<typeof businessEntityQuerySchema>;
