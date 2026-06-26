import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuditLogQuery, Paginated } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

@Injectable()
export class AuditService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async findAll(query: AuditLogQuery): Promise<Paginated<Prisma.AuditLogGetPayload<object>>> {
    const where: Prisma.AuditLogWhereInput = {};
    if (query.entity) where.entity = query.entity;
    if (query.entityId) where.entityId = query.entityId;
    if (query.userId) where.userId = query.userId;
    if (query.action) where.action = query.action;
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) where.createdAt.gte = query.dateFrom;
      if (query.dateTo) where.createdAt.lte = query.dateTo;
    }

    const { skip, take } = toPrismaPagination(query.page, query.pageSize);
    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return paginate(data, total, query.page, query.pageSize);
  }
}
