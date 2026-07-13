import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { ChequeQuery, UpdateChequeEstadoInput, Paginated } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

const include = {
  businessEntity: { select: { id: true, razonSocial: true } },
} satisfies Prisma.ChequeInclude;

@Injectable()
export class ChequesService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async findAll(query: ChequeQuery): Promise<Paginated<Prisma.ChequeGetPayload<{ include: typeof include }>>> {
    const where: Prisma.ChequeWhereInput = {};
    if (query.estado) where.estado = query.estado;
    if (query.origen) where.origen = query.origen;
    if (query.search) where.numero = { contains: query.search, mode: 'insensitive' };

    const { skip, take } = toPrismaPagination(query.page, query.pageSize);
    const [data, total] = await Promise.all([
      this.prisma.cheque.findMany({
        where,
        include,
        orderBy: { fechaVencimiento: 'asc' },
        skip,
        take,
      }),
      this.prisma.cheque.count({ where }),
    ]);
    return paginate(data, total, query.page, query.pageSize);
  }

  async updateEstado(id: string, dto: UpdateChequeEstadoInput) {
    const cheque = await this.prisma.cheque.findFirst({ where: { id } });
    if (!cheque) throw new NotFoundException('Cheque no encontrado');
    return this.prisma.cheque.update({ where: { id }, data: { estado: dto.estado } });
  }
}
