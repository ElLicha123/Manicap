import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { CreateAsientoInput, AsientoQuery, Paginated } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

const D = Prisma.Decimal;

const detailInclude = {
  lineas: { include: { cuenta: { select: { id: true, codigo: true, nombre: true } } } },
} satisfies Prisma.AsientoContableInclude;

@Injectable()
export class AsientosService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async create(dto: CreateAsientoInput) {
    return this.prisma.$transaction(async (tx) => {
      const seq = await tx.asientoSequence.upsert({
        where: { id: 'default' },
        create: { id: 'default', ultimoNumero: 1 },
        update: { ultimoNumero: { increment: 1 } },
      });

      return tx.asientoContable.create({
        data: {
          numero: seq.ultimoNumero,
          fecha: dto.fecha,
          descripcion: dto.descripcion,
          origen: 'MANUAL',
          lineas: {
            create: dto.lineas.map((l) => ({
              cuentaContableId: l.cuentaContableId,
              debe: new D(l.debe),
              haber: new D(l.haber),
              descripcion: l.descripcion ?? null,
            })),
          },
        },
        include: detailInclude,
      });
    });
  }

  async findAll(query: AsientoQuery): Promise<Paginated<Prisma.AsientoContableGetPayload<{ include: typeof detailInclude }>>> {
    const where: Prisma.AsientoContableWhereInput = {};
    if (query.desde || query.hasta) {
      where.fecha = {};
      if (query.desde) where.fecha.gte = query.desde;
      if (query.hasta) where.fecha.lte = query.hasta;
    }
    const { skip, take } = toPrismaPagination(query.page, query.pageSize);
    const [data, total] = await Promise.all([
      this.prisma.asientoContable.findMany({
        where,
        include: detailInclude,
        orderBy: { fecha: 'desc' },
        skip,
        take,
      }),
      this.prisma.asientoContable.count({ where }),
    ]);
    return paginate(data, total, query.page, query.pageSize);
  }

  async findOne(id: string) {
    const asiento = await this.prisma.asientoContable.findFirst({ where: { id }, include: detailInclude });
    if (!asiento) throw new NotFoundException('Asiento no encontrado');
    return asiento;
  }
}
