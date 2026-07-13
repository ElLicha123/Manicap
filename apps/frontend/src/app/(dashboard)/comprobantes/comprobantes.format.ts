import { TIPO_COMPROBANTE_META, type TipoComprobante } from '@manicap/shared';

/** Formatea el numero de comprobante (letra + PDV-correlativo, o numero externo). */
export function comprobanteNumero(c: {
  tipo: TipoComprobante;
  numero: number | null;
  numeroExterno: string | null;
  puntoDeVenta?: { numero: number } | null;
}): string {
  const meta = TIPO_COMPROBANTE_META[c.tipo];
  if (!meta.numeraInterno) return c.numeroExterno ?? '-';
  const pv = String(c.puntoDeVenta?.numero ?? 0).padStart(4, '0');
  const nro = String(c.numero ?? 0).padStart(8, '0');
  return `${meta.letra} ${pv}-${nro}`;
}
