import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination.js';

export const TipoCuenta = {
  ACTIVO: 'ACTIVO',
  PASIVO: 'PASIVO',
  PATRIMONIO: 'PATRIMONIO',
  INGRESO: 'INGRESO',
  EGRESO: 'EGRESO',
} as const;
export type TipoCuenta = (typeof TipoCuenta)[keyof typeof TipoCuenta];

export const tipoCuentaLabels: Record<string, string> = {
  ACTIVO: 'Activo',
  PASIVO: 'Pasivo',
  PATRIMONIO: 'Patrimonio',
  INGRESO: 'Ingreso',
  EGRESO: 'Egreso',
};

export const OrigenAsiento = {
  MANUAL: 'MANUAL',
  COMPROBANTE: 'COMPROBANTE',
  RECIBO: 'RECIBO',
} as const;
export type OrigenAsiento = (typeof OrigenAsiento)[keyof typeof OrigenAsiento];

// ---- Plan de cuentas ----
export const createCuentaSchema = z.object({
  codigo: z.string().trim().min(1, 'El codigo es requerido'),
  nombre: z.string().trim().min(1, 'El nombre es requerido'),
  tipo: z.nativeEnum(TipoCuenta),
  imputable: z.boolean().default(true),
});
export type CreateCuentaInput = z.infer<typeof createCuentaSchema>;

export const updateCuentaSchema = createCuentaSchema.partial();
export type UpdateCuentaInput = z.infer<typeof updateCuentaSchema>;

// ---- Asientos ----
function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export const asientoLineaSchema = z.object({
  cuentaContableId: z.string().min(1, 'Seleccione una cuenta'),
  debe: z.coerce.number().nonnegative().default(0),
  haber: z.coerce.number().nonnegative().default(0),
  descripcion: z.string().trim().optional(),
});

export const createAsientoSchema = z
  .object({
    fecha: z.coerce.date(),
    descripcion: z.string().trim().min(1, 'Ingrese una descripcion'),
    lineas: z.array(asientoLineaSchema).min(2, 'Un asiento requiere al menos 2 lineas'),
  })
  .superRefine((data, ctx) => {
    let debe = 0;
    let haber = 0;
    data.lineas.forEach((l, i) => {
      if (l.debe > 0 && l.haber > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Una linea no puede tener debe y haber a la vez',
          path: ['lineas', i],
        });
      }
      debe += l.debe;
      haber += l.haber;
    });
    if (round2(debe) !== round2(haber)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `El asiento no balancea (debe ${round2(debe)} ≠ haber ${round2(haber)})`,
        path: ['lineas'],
      });
    }
    if (round2(debe) === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'El importe debe ser mayor a 0', path: ['lineas'] });
    }
  });
export type CreateAsientoInput = z.infer<typeof createAsientoSchema>;

export const asientoQuerySchema = paginationQuerySchema.extend({
  desde: z.coerce.date().optional(),
  hasta: z.coerce.date().optional(),
});
export type AsientoQuery = z.infer<typeof asientoQuerySchema>;

// ---- Reportes ----
export const mayorQuerySchema = z.object({
  desde: z.coerce.date().optional(),
  hasta: z.coerce.date().optional(),
});
export type MayorQuery = z.infer<typeof mayorQuerySchema>;

export const libroIvaQuerySchema = z.object({
  tipo: z.enum(['VENTAS', 'COMPRAS']),
  desde: z.coerce.date().optional(),
  hasta: z.coerce.date().optional(),
});
export type LibroIvaQuery = z.infer<typeof libroIvaQuerySchema>;
