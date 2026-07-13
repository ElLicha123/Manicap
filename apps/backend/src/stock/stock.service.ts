import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { StockQuery, MovimientoStockInput, Paginated } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

const D = Prisma.Decimal;

export interface ExistenciaRow {
  id: string;
  codigo: string;
  nombre: string;
  unidadMedida: string;
  stock: string;
  stockMinimo: string;
  bajoStock: boolean;
}

@Injectable()
export class StockService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async listExistencias(query: StockQuery): Promise<Paginated<ExistenciaRow>> {
    const where: Prisma.ProductWhereInput = {};
    if (query.search) {
      where.OR = [
        { codigo: { contains: query.search, mode: 'insensitive' } },
        { nombre: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.soloBajoStock) {
      // No se pueden comparar dos columnas en el where de Prisma -> ids por SQL.
      const rows = await this.prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM products
        WHERE "deletedAt" IS NULL AND stock < "stockMinimo" AND "stockMinimo" > 0`;
      where.id = { in: rows.map((r) => r.id) };
    }

    const { skip, take } = toPrismaPagination(query.page, query.pageSize);
    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        select: { id: true, codigo: true, nombre: true, unidadMedida: true, stock: true, stockMinimo: true },
        orderBy: { nombre: 'asc' },
        skip,
        take,
      }),
      this.prisma.product.count({ where }),
    ]);

    const data: ExistenciaRow[] = products.map((p) => ({
      id: p.id,
      codigo: p.codigo,
      nombre: p.nombre,
      unidadMedida: p.unidadMedida,
      stock: new D(p.stock).toFixed(3),
      stockMinimo: new D(p.stockMinimo).toFixed(3),
      bajoStock: new D(p.stockMinimo).gt(0) && new D(p.stock).lt(p.stockMinimo),
    }));
    return paginate(data, total, query.page, query.pageSize);
  }

  async kardex(productId: string, page: number, pageSize: number) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId },
      select: { id: true, codigo: true, nombre: true, stock: true },
    });
    if (!product) throw new NotFoundException('Producto no encontrado');

    const { skip, take } = toPrismaPagination(page, pageSize);
    const [movimientos, total] = await Promise.all([
      this.prisma.movimientoStock.findMany({
        where: { productId },
        orderBy: { fecha: 'desc' },
        skip,
        take,
      }),
      this.prisma.movimientoStock.count({ where: { productId } }),
    ]);
    return { product: { ...product, stock: new D(product.stock).toFixed(3) }, ...paginate(movimientos, total, page, pageSize) };
  }

  async movimientoManual(dto: MovimientoStockInput) {
    const product = await this.prisma.product.findFirst({ where: { id: dto.productId } });
    if (!product) throw new BadRequestException('Producto inexistente');

    const cantidad = new D(dto.cantidad);
    return this.prisma.$transaction(async (tx) => {
      const prod =
        dto.tipo === 'AJUSTE'
          ? await tx.product.update({ where: { id: dto.productId }, data: { stock: cantidad } })
          : await tx.product.update({
              where: { id: dto.productId },
              data: { stock: { increment: dto.tipo === 'EGRESO' ? cantidad.negated() : cantidad } },
            });

      return tx.movimientoStock.create({
        data: {
          productId: dto.productId,
          fecha: dto.fecha ?? new Date(),
          tipo: dto.tipo,
          cantidad,
          stockResultante: prod.stock,
          descripcion: dto.descripcion,
        },
      });
    });
  }
}
