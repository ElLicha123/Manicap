import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { MayorQuery, LibroIvaQuery } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';

const D = Prisma.Decimal;

@Injectable()
export class ReportesService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  /** Libro mayor de una cuenta: movimientos con saldo acumulado. */
  async mayor(cuentaId: string, query: MayorQuery) {
    const cuenta = await this.prisma.cuentaContable.findFirst({
      where: { id: cuentaId },
      select: { id: true, codigo: true, nombre: true, tipo: true },
    });
    if (!cuenta) throw new NotFoundException('Cuenta no encontrada');

    // Saldo inicial (movimientos anteriores a "desde").
    let saldoInicial = new D(0);
    if (query.desde) {
      const agg = await this.prisma.asientoLinea.aggregate({
        where: {
          cuentaContableId: cuentaId,
          asiento: { deletedAt: null, fecha: { lt: query.desde } },
        },
        _sum: { debe: true, haber: true },
      });
      saldoInicial = new D(agg._sum.debe ?? 0).minus(agg._sum.haber ?? 0);
    }

    const fechaWhere: Prisma.DateTimeFilter = {};
    if (query.desde) fechaWhere.gte = query.desde;
    if (query.hasta) fechaWhere.lte = query.hasta;

    const lineas = await this.prisma.asientoLinea.findMany({
      where: {
        cuentaContableId: cuentaId,
        asiento: { deletedAt: null, ...(query.desde || query.hasta ? { fecha: fechaWhere } : {}) },
      },
      include: { asiento: { select: { numero: true, fecha: true, descripcion: true } } },
      orderBy: [{ asiento: { fecha: 'asc' } }, { asiento: { numero: 'asc' } }],
      take: 1000,
    });

    let saldo = saldoInicial;
    const movimientos = lineas.map((l) => {
      saldo = saldo.plus(l.debe).minus(l.haber);
      return {
        asientoNumero: l.asiento.numero,
        fecha: l.asiento.fecha.toISOString(),
        descripcion: l.descripcion ?? l.asiento.descripcion,
        debe: new D(l.debe).toFixed(2),
        haber: new D(l.haber).toFixed(2),
        saldo: saldo.toFixed(2),
      };
    });

    return {
      cuenta,
      saldoInicial: saldoInicial.toFixed(2),
      saldoFinal: saldo.toFixed(2),
      movimientos,
    };
  }

  /** Balance de sumas y saldos: totales por cuenta. */
  async balance() {
    const grupos = await this.prisma.asientoLinea.groupBy({
      by: ['cuentaContableId'],
      where: { asiento: { deletedAt: null } },
      _sum: { debe: true, haber: true },
    });
    const cuentas = await this.prisma.cuentaContable.findMany({
      select: { id: true, codigo: true, nombre: true, tipo: true },
      orderBy: { codigo: 'asc' },
    });
    const mapa = new Map(grupos.map((g) => [g.cuentaContableId, g._sum]));

    let totalDebe = new D(0);
    let totalHaber = new D(0);
    const filas = cuentas
      .map((c) => {
        const s = mapa.get(c.id);
        const debe = new D(s?.debe ?? 0);
        const haber = new D(s?.haber ?? 0);
        totalDebe = totalDebe.plus(debe);
        totalHaber = totalHaber.plus(haber);
        return {
          ...c,
          debe: debe.toFixed(2),
          haber: haber.toFixed(2),
          saldo: debe.minus(haber).toFixed(2),
        };
      })
      .filter((f) => f.debe !== '0.00' || f.haber !== '0.00');

    return { filas, totalDebe: totalDebe.toFixed(2), totalHaber: totalHaber.toFixed(2) };
  }

  /** Libro IVA (ventas o compras): derivado de los comprobantes emitidos. */
  async libroIva(query: LibroIvaQuery) {
    const clase = query.tipo === 'VENTAS' ? 'VENTA' : 'COMPRA';
    const where: Prisma.ComprobanteWhereInput = { clase, estado: 'EMITIDO' };
    if (query.desde || query.hasta) {
      where.fecha = {};
      if (query.desde) where.fecha.gte = query.desde;
      if (query.hasta) where.fecha.lte = query.hasta;
    }

    const comprobantes = await this.prisma.comprobante.findMany({
      where,
      include: {
        businessEntity: { select: { razonSocial: true, tipoDocumento: true, numeroDocumento: true } },
      },
      orderBy: { fecha: 'asc' },
      take: 2000,
    });

    let totalNeto = new D(0);
    let totalIva = new D(0);
    let totalTotal = new D(0);
    const filas = comprobantes.map((c) => {
      totalNeto = totalNeto.plus(c.subtotal);
      totalIva = totalIva.plus(c.iva);
      totalTotal = totalTotal.plus(c.total);
      return {
        fecha: c.fecha.toISOString(),
        tipo: c.tipo,
        numero: c.numero,
        numeroExterno: c.numeroExterno,
        razonSocial: c.businessEntity.razonSocial,
        documento: `${c.businessEntity.tipoDocumento} ${c.businessEntity.numeroDocumento}`,
        neto: new D(c.subtotal).toFixed(2),
        iva: new D(c.iva).toFixed(2),
        total: new D(c.total).toFixed(2),
      };
    });

    return {
      filas,
      totalNeto: totalNeto.toFixed(2),
      totalIva: totalIva.toFixed(2),
      totalTotal: totalTotal.toFixed(2),
    };
  }
}
