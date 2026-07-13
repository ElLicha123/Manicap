import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  CcResumenQuery,
  CcMovimientosQuery,
  CcResumenItem,
  CcExtracto,
  CcMovimiento,
  Paginated,
} from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

const D = Prisma.Decimal;

@Injectable()
export class CuentasCorrientesService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  /** Listado de terceros con su saldo (Σ debe − Σ haber). */
  async resumen(query: CcResumenQuery): Promise<Paginated<CcResumenItem>> {
    const where: Prisma.BusinessEntityWhereInput = {};
    if (query.tipo === 'cliente') where.esCliente = true;
    if (query.tipo === 'proveedor') where.esProveedor = true;
    if (query.search) {
      where.razonSocial = { contains: query.search, mode: 'insensitive' };
    }

    const { skip, take } = toPrismaPagination(query.page, query.pageSize);
    const [entities, total] = await Promise.all([
      this.prisma.businessEntity.findMany({
        where,
        select: { id: true, razonSocial: true, esCliente: true, esProveedor: true },
        orderBy: { razonSocial: 'asc' },
        skip,
        take,
      }),
      this.prisma.businessEntity.count({ where }),
    ]);

    const ids = entities.map((e) => e.id);
    const grouped = ids.length
      ? await this.prisma.movimientoCuentaCorriente.groupBy({
          by: ['businessEntityId'],
          where: { businessEntityId: { in: ids } },
          _sum: { debe: true, haber: true },
        })
      : [];
    const saldoMap = new Map(
      grouped.map((g) => [
        g.businessEntityId,
        new D(g._sum.debe ?? 0).minus(g._sum.haber ?? 0).toFixed(2),
      ]),
    );

    const data: CcResumenItem[] = entities.map((e) => ({
      id: e.id,
      razonSocial: e.razonSocial,
      esCliente: e.esCliente,
      esProveedor: e.esProveedor,
      saldo: saldoMap.get(e.id) ?? '0.00',
    }));
    return paginate(data, total, query.page, query.pageSize);
  }

  /** Extracto (movimientos con saldo acumulado) de un tercero. */
  async extracto(businessEntityId: string, query: CcMovimientosQuery): Promise<CcExtracto> {
    const entity = await this.prisma.businessEntity.findFirst({ where: { id: businessEntityId } });
    if (!entity) throw new NotFoundException('Cliente/proveedor no encontrado');

    // Saldo inicial = movimientos anteriores a "desde" (si se filtra por fecha).
    let saldoInicial = new D(0);
    if (query.desde) {
      const agg = await this.prisma.movimientoCuentaCorriente.aggregate({
        where: { businessEntityId, fecha: { lt: query.desde } },
        _sum: { debe: true, haber: true },
      });
      saldoInicial = new D(agg._sum.debe ?? 0).minus(agg._sum.haber ?? 0);
    }

    const fechaWhere: Prisma.DateTimeFilter = {};
    if (query.desde) fechaWhere.gte = query.desde;
    if (query.hasta) fechaWhere.lte = query.hasta;

    const movs = await this.prisma.movimientoCuentaCorriente.findMany({
      where: {
        businessEntityId,
        ...(query.desde || query.hasta ? { fecha: fechaWhere } : {}),
      },
      orderBy: [{ fecha: 'asc' }, { createdAt: 'asc' }],
      take: 1000,
    });

    let running = saldoInicial;
    const movimientos: CcMovimiento[] = movs.map((m) => {
      running = running.plus(m.debe).minus(m.haber);
      return {
        id: m.id,
        fecha: m.fecha.toISOString(),
        descripcion: m.descripcion,
        comprobanteId: m.comprobanteId,
        debe: new D(m.debe).toFixed(2),
        haber: new D(m.haber).toFixed(2),
        saldo: running.toFixed(2),
      };
    });

    return {
      saldoInicial: saldoInicial.toFixed(2),
      saldoFinal: running.toFixed(2),
      movimientos,
    };
  }

  /** Saldo actual de un tercero. */
  async saldo(businessEntityId: string): Promise<{ saldo: string }> {
    const agg = await this.prisma.movimientoCuentaCorriente.aggregate({
      where: { businessEntityId },
      _sum: { debe: true, haber: true },
    });
    return { saldo: new D(agg._sum.debe ?? 0).minus(agg._sum.haber ?? 0).toFixed(2) };
  }
}
