import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  CreateBusinessEntityInput,
  UpdateBusinessEntityInput,
  BusinessEntityQuery,
  Paginated,
} from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

type Entity = Prisma.BusinessEntityGetPayload<object>;

@Injectable()
export class BusinessEntitiesService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async create(dto: CreateBusinessEntityInput): Promise<Entity> {
    try {
      return await this.prisma.businessEntity.create({
        data: { ...dto, email: dto.email || null },
      });
    } catch (e) {
      throw this.translateError(e);
    }
  }

  async findAll(query: BusinessEntityQuery): Promise<Paginated<Entity>> {
    const where: Prisma.BusinessEntityWhereInput = {};
    if (query.tipo === 'cliente') where.esCliente = true;
    if (query.tipo === 'proveedor') where.esProveedor = true;
    if (query.search) {
      where.OR = [
        { razonSocial: { contains: query.search, mode: 'insensitive' } },
        { nombreFantasia: { contains: query.search, mode: 'insensitive' } },
        { numeroDocumento: { contains: query.search } },
      ];
    }

    const { skip, take } = toPrismaPagination(query.page, query.pageSize);
    const [data, total] = await Promise.all([
      this.prisma.businessEntity.findMany({
        where,
        orderBy: { razonSocial: 'asc' },
        skip,
        take,
      }),
      this.prisma.businessEntity.count({ where }),
    ]);
    return paginate(data, total, query.page, query.pageSize);
  }

  async findOne(id: string): Promise<Entity> {
    const entity = await this.prisma.businessEntity.findFirst({ where: { id } });
    if (!entity) throw new NotFoundException('Cliente/proveedor no encontrado');
    return entity;
  }

  async update(id: string, dto: UpdateBusinessEntityInput): Promise<Entity> {
    await this.findOne(id);
    const data: Prisma.BusinessEntityUpdateInput = { ...dto };
    if (dto.email !== undefined) data.email = dto.email || null;
    try {
      return await this.prisma.businessEntity.update({ where: { id }, data });
    } catch (e) {
      throw this.translateError(e);
    }
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.businessEntity.delete({ where: { id } });
  }

  private translateError(e: unknown): Error {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return new ConflictException('Ya existe un registro con ese tipo y numero de documento');
    }
    return e as Error;
  }
}
