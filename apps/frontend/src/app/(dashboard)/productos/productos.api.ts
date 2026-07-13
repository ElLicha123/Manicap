import type {
  CreateProductInput,
  UpdateProductInput,
  UnidadMedida,
} from '@manicap/shared';
import { createCrudHooks } from '@/lib/api/use-crud';

export interface ProductRow {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  unidadMedida: UnidadMedida;
  // Decimal serializado como string por Prisma.
  precioUnitario: string;
  alicuotaIva: string;
  rnpa: string | null;
  codigoBarras: string | null;
  activo: boolean;
  stock: string;
  stockMinimo: string;
}

export const productosHooks = createCrudHooks<ProductRow, CreateProductInput, UpdateProductInput>(
  'products',
  'products',
);
