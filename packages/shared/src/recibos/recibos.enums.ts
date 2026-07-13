/**
 * Enums de recibos (cobros/pagos), medios de pago y cheques.
 * En sincronia con schema.prisma.
 */

export const TipoRecibo = {
  COBRO: 'COBRO', // ingreso de dinero de un cliente
  PAGO: 'PAGO', // egreso de dinero a un proveedor
} as const;
export type TipoRecibo = (typeof TipoRecibo)[keyof typeof TipoRecibo];

export const EstadoRecibo = {
  EMITIDO: 'EMITIDO',
  ANULADO: 'ANULADO',
} as const;
export type EstadoRecibo = (typeof EstadoRecibo)[keyof typeof EstadoRecibo];

export const MedioPago = {
  EFECTIVO: 'EFECTIVO',
  TRANSFERENCIA: 'TRANSFERENCIA',
  CHEQUE: 'CHEQUE',
} as const;
export type MedioPago = (typeof MedioPago)[keyof typeof MedioPago];

export const EstadoCheque = {
  EN_CARTERA: 'EN_CARTERA', // recibido, disponible
  ENTREGADO: 'ENTREGADO', // usado en un pago (endosado o propio)
  DEPOSITADO: 'DEPOSITADO',
  RECHAZADO: 'RECHAZADO',
} as const;
export type EstadoCheque = (typeof EstadoCheque)[keyof typeof EstadoCheque];

export const OrigenCheque = {
  RECIBIDO: 'RECIBIDO', // de un tercero (entra en un cobro)
  PROPIO: 'PROPIO', // emitido por nosotros (sale en un pago)
} as const;
export type OrigenCheque = (typeof OrigenCheque)[keyof typeof OrigenCheque];

export const tipoReciboLabels: Record<string, string> = {
  COBRO: 'Recibo de cobro',
  PAGO: 'Orden de pago',
};

export const medioPagoLabels: Record<string, string> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  CHEQUE: 'Cheque',
};

export const estadoChequeLabels: Record<string, string> = {
  EN_CARTERA: 'En cartera',
  ENTREGADO: 'Entregado',
  DEPOSITADO: 'Depositado',
  RECHAZADO: 'Rechazado',
};
