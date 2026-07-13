/**
 * Calculo de totales de comprobantes. Funcion PURA compartida por back y front
 * para que ambos calculen exactamente igual. El backend es la autoridad final.
 *
 * Trabaja con strings/numbers y redondea a 2 decimales con aritmetica entera
 * (centavos) para evitar errores de punto flotante.
 */

export interface ItemInput {
  cantidad: number;
  precioUnitario: number;
  alicuotaIva: number;
}

export interface ItemCalculado {
  cantidad: number;
  precioUnitario: number;
  alicuotaIva: number;
  subtotal: number; // neto (cantidad * precio), sin IVA
  ivaImporte: number;
  total: number; // subtotal + iva
}

export interface TotalesComprobante {
  items: ItemCalculado[];
  subtotal: number;
  iva: number;
  total: number;
}

/** Redondea a 2 decimales de forma estable. */
function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Calcula importes por item y totales del comprobante.
 * @param items lineas del comprobante
 * @param opts.ivaIncluido true si los precios YA incluyen IVA (comprobantes "B").
 *        Por defecto false (precios netos, ej. Factura "A").
 */
export function calcularTotales(
  items: ItemInput[],
  opts: { ivaIncluido?: boolean } = {},
): TotalesComprobante {
  const ivaIncluido = opts.ivaIncluido ?? false;

  const calculados: ItemCalculado[] = items.map((it) => {
    const cantidad = Number(it.cantidad) || 0;
    const precio = Number(it.precioUnitario) || 0;
    const alic = Number(it.alicuotaIva) || 0;

    const bruto = cantidad * precio;
    let subtotal: number;
    let ivaImporte: number;

    if (ivaIncluido) {
      // El precio ya trae IVA: separamos el neto.
      subtotal = round2(bruto / (1 + alic / 100));
      ivaImporte = round2(bruto - subtotal);
    } else {
      subtotal = round2(bruto);
      ivaImporte = round2(subtotal * (alic / 100));
    }

    return {
      cantidad,
      precioUnitario: precio,
      alicuotaIva: alic,
      subtotal,
      ivaImporte,
      total: round2(subtotal + ivaImporte),
    };
  });

  const subtotal = round2(calculados.reduce((a, i) => a + i.subtotal, 0));
  const iva = round2(calculados.reduce((a, i) => a + i.ivaImporte, 0));
  const total = round2(subtotal + iva);

  return { items: calculados, subtotal, iva, total };
}
