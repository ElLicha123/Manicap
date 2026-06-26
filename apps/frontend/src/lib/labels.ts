import { CondicionIva, TipoDocumento, UnidadMedida } from '@manicap/shared';

export const condicionIvaLabels: Record<string, string> = {
  [CondicionIva.RESPONSABLE_INSCRIPTO]: 'Responsable Inscripto',
  [CondicionIva.MONOTRIBUTO]: 'Monotributo',
  [CondicionIva.EXENTO]: 'Exento',
  [CondicionIva.CONSUMIDOR_FINAL]: 'Consumidor Final',
  [CondicionIva.NO_RESPONSABLE]: 'No Responsable',
};

export const tipoDocumentoLabels: Record<string, string> = {
  [TipoDocumento.CUIT]: 'CUIT',
  [TipoDocumento.CUIL]: 'CUIL',
  [TipoDocumento.DNI]: 'DNI',
};

export const unidadMedidaLabels: Record<string, string> = {
  [UnidadMedida.KG]: 'Kilogramo',
  [UnidadMedida.UNIDAD]: 'Unidad',
  [UnidadMedida.LITRO]: 'Litro',
  [UnidadMedida.TONELADA]: 'Tonelada',
};
