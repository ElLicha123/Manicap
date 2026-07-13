import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { CreatePuntoVentaInput, UpdatePuntoVentaInput, Paginated } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

type PuntoVenta = Prisma.PuntoDeVentaGetPayload<object>;

@Injectable()
export class PuntosVentaService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async create(dto: CreatePuntoVentaInput): Promise<PuntoVenta> {
    try {
      return await this.prisma.puntoDeVenta.create({ data: dto });
    } catch (e) {
      throw this.translateError(e);
    }
  }

  async findAll(page: number, pageSize: number, search?: string): Promise<Paginated<PuntoVenta>> {
    const where: Prisma.PuntoDeVentaWhereInput = search
      ? { nombre: { contains: search, mode: 'insensitive' } }
      : {};
    const { skip, take } = toPrismaPagination(page, pageSize);
    const [data, total] = await Promise.all([
      this.prisma.puntoDeVenta.findMany({ where, orderBy: { numero: 'asc' }, skip, take }),
      this.prisma.puntoDeVenta.count({ where }),
    ]);
    return paginate(data, total, page, pageSize);
  }

  async findOne(id: string): Promise<PuntoVenta> {
    const pv = await this.prisma.puntoDeVenta.findFirst({ where: { id } });
    if (!pv) throw new NotFoundException('Punto de venta no encontrado');
    return pv;
  }

  async update(id: string, dto: UpdatePuntoVentaInput): Promise<PuntoVenta> {
    await this.findOne(id);
    try {
      return await this.prisma.puntoDeVenta.update({ where: { id }, data: dto });
    } catch (e) {
      throw this.translateError(e);
    }
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.puntoDeVenta.delete({ where: { id } });
  }

  private translateError(e: unknown): Error {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return new ConflictException('Ya existe un punto de venta con ese numero');
    }
    return e as Error;
  }
}
