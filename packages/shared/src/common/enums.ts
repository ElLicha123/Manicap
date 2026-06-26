/**
 * Enums de dominio compartidos. Se completan en sus fases respectivas
 * (clientes/proveedores en Fase 5, productos en Fase 6). Definidos aca
 * para que back y front usen exactamente los mismos valores.
 */

export const TipoDocumento = {
  CUIT: 'CUIT',
  CUIL: 'CUIL',
  DNI: 'DNI',
} as const;
export type TipoDocumento = (typeof TipoDocumento)[keyof typeof TipoDocumento];

export const CondicionIva = {
  RESPONSABLE_INSCRIPTO: 'RESPONSABLE_INSCRIPTO',
  MONOTRIBUTO: 'MONOTRIBUTO',
  EXENTO: 'EXENTO',
  CONSUMIDOR_FINAL: 'CONSUMIDOR_FINAL',
  NO_RESPONSABLE: 'NO_RESPONSABLE',
} as const;
export type CondicionIva = (typeof CondicionIva)[keyof typeof CondicionIva];

export const UnidadMedida = {
  KG: 'KG',
  UNIDAD: 'UNIDAD',
  LITRO: 'LITRO',
  TONELADA: 'TONELADA',
} as const;
export type UnidadMedida = (typeof UnidadMedida)[keyof typeof UnidadMedida];
