/**
 * Enums y metadata de comprobantes (en sincronia con schema.prisma).
 */

export const TipoComprobante = {
  FACTURA_A: 'FACTURA_A',
  REMITO_B: 'REMITO_B',
  NOTA_CREDITO_A: 'NOTA_CREDITO_A',
  NOTA_DEBITO_A: 'NOTA_DEBITO_A',
  FACTURA_COMPRA: 'FACTURA_COMPRA',
} as const;
export type TipoComprobante = (typeof TipoComprobante)[keyof typeof TipoComprobante];

export const ClaseComprobante = {
  VENTA: 'VENTA',
  COMPRA: 'COMPRA',
} as const;
export type ClaseComprobante = (typeof ClaseComprobante)[keyof typeof ClaseComprobante];

export const EstadoComprobante = {
  EMITIDO: 'EMITIDO',
  ANULADO: 'ANULADO',
} as const;
export type EstadoComprobante = (typeof EstadoComprobante)[keyof typeof EstadoComprobante];

/** Efecto en la cuenta corriente del tercero (para Fase 12). */
export type EfectoCuentaCorriente = 'DEBE' | 'HABER' | null;

export interface TipoComprobanteMeta {
  label: string;
  clase: ClaseComprobante;
  letra: string;
  /** Numeracion interna propia (correlativo por PDV). false = usa numeroExterno. */
  numeraInterno: boolean;
  /** Requiere remito de viaje asociado. */
  requiereRemitoViaje: boolean;
  /** Efecto en CC del tercero (Fase 12). */
  efectoCC: EfectoCuentaCorriente;
  /** Efecto en stock de los items con producto (Fase 14). */
  efectoStock: 'INGRESO' | 'EGRESO' | null;
  /** Puede referenciar un comprobante asociado (NC/ND). */
  requiereAsociado: boolean;
}

export const TIPO_COMPROBANTE_META: Record<TipoComprobante, TipoComprobanteMeta> = {
  FACTURA_A: {
    label: 'Factura A',
    clase: ClaseComprobante.VENTA,
    letra: 'A',
    numeraInterno: true,
    requiereRemitoViaje: true,
    efectoCC: 'DEBE',
    efectoStock: 'EGRESO',
    requiereAsociado: false,
  },
  REMITO_B: {
    label: 'Remito B',
    clase: ClaseComprobante.VENTA,
    letra: 'B',
    numeraInterno: true,
    requiereRemitoViaje: true,
    efectoCC: 'DEBE',
    efectoStock: 'EGRESO',
    requiereAsociado: false,
  },
  NOTA_CREDITO_A: {
    label: 'Nota de Credito A',
    clase: ClaseComprobante.VENTA,
    letra: 'A',
    numeraInterno: true,
    requiereRemitoViaje: false,
    efectoCC: 'HABER',
    efectoStock: 'INGRESO',
    requiereAsociado: true,
  },
  NOTA_DEBITO_A: {
    label: 'Nota de Debito A',
    clase: ClaseComprobante.VENTA,
    letra: 'A',
    numeraInterno: true,
    requiereRemitoViaje: false,
    efectoCC: 'DEBE',
    efectoStock: null,
    requiereAsociado: true,
  },
  FACTURA_COMPRA: {
    label: 'Factura de Compra',
    clase: ClaseComprobante.COMPRA,
    letra: '-',
    numeraInterno: false,
    requiereRemitoViaje: false,
    efectoCC: 'HABER',
    efectoStock: 'INGRESO',
    requiereAsociado: false,
  },
};
