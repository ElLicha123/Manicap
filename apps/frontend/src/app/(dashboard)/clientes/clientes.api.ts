import type {
  CreateBusinessEntityInput,
  UpdateBusinessEntityInput,
  CondicionIva,
  TipoDocumento,
} from '@manicap/shared';
import { createCrudHooks } from '@/lib/api/use-crud';

export interface BusinessEntityRow {
  id: string;
  razonSocial: string;
  nombreFantasia: string | null;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  condicionIva: CondicionIva;
  esCliente: boolean;
  esProveedor: boolean;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  localidad: string | null;
  provincia: string | null;
}

export const clientesHooks = createCrudHooks<
  BusinessEntityRow,
  CreateBusinessEntityInput,
  UpdateBusinessEntityInput
>('business-entities', 'business-entities');
