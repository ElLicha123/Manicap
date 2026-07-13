import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { CreateCuentaInput, UpdateCuentaInput, Paginated } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

type Cuenta = Prisma.CuentaContableGetPayload<object>;

@Injectable()
export class CuentasService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async create(dto: CreateCuentaInput): Promise<Cuenta> {
    try {
      return await this.prisma.cuentaContable.create({ data: dto });
    } catch (e) {
      throw this.translate(e);
    }
  }

  async findAll(page: number, pageSize: number, search?: string): Promise<Paginated<Cuenta>> {
    const where: Prisma.CuentaContableWhereInput = search
      ? {
          OR: [
            { codigo: { contains: search, mode: 'insensitive' } },
            { nombre: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};
    const { skip, take } = toPrismaPagination(page, pageSize);
    const [data, total] = await Promise.all([
      this.prisma.cuentaContable.findMany({ where, orderBy: { codigo: 'asc' }, skip, take }),
      this.prisma.cuentaContable.count({ where }),
    ]);
    return paginate(data, total, page, pageSize);
  }

  async findOne(id: string): Promise<Cuenta> {
    const c = await this.prisma.cuentaContable.findFirst({ where: { id } });
    if (!c) throw new NotFoundException('Cuenta no encontrada');
    return c;
  }

  async update(id: string, dto: UpdateCuentaInput): Promise<Cuenta> {
    await this.findOne(id);
    try {
      return await this.prisma.cuentaContable.update({ where: { id }, data: dto });
    } catch (e) {
      throw this.translate(e);
    }
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.cuentaContable.delete({ where: { id } });
  }

  private translate(e: unknown): Error {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return new ConflictException('Ya existe una cuenta con ese codigo');
    }
    return e as Error;
  }
}
