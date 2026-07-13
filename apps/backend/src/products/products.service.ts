import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { CreateProductInput, UpdateProductInput, Paginated } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

type Product = Prisma.ProductGetPayload<object>;

@Injectable()
export class ProductsService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async create(dto: CreateProductInput): Promise<Product> {
    try {
      return await this.prisma.product.create({
        data: {
          codigo: dto.codigo,
          nombre: dto.nombre,
          descripcion: dto.descripcion,
          unidadMedida: dto.unidadMedida,
          precioUnitario: new Prisma.Decimal(dto.precioUnitario),
          alicuotaIva: new Prisma.Decimal(dto.alicuotaIva),
          rnpa: dto.rnpa,
          codigoBarras: dto.codigoBarras,
          valorNutricional: dto.valorNutricional as Prisma.InputJsonValue | undefined,
          activo: dto.activo,
          stockMinimo: dto.stockMinimo !== undefined ? new Prisma.Decimal(dto.stockMinimo) : undefined,
        },
      });
    } catch (e) {
      throw this.translateError(e);
    }
  }

  async findAll(page: number, pageSize: number, search?: string): Promise<Paginated<Product>> {
    const where: Prisma.ProductWhereInput = search
      ? {
          OR: [
            { codigo: { contains: search, mode: 'insensitive' } },
            { nombre: { contains: search, mode: 'insensitive' } },
            { codigoBarras: { contains: search } },
          ],
        }
      : {};

    const { skip, take } = toPrismaPagination(page, pageSize);
    const [data, total] = await Promise.all([
      this.prisma.product.findMany({ where, orderBy: { nombre: 'asc' }, skip, take }),
      this.prisma.product.count({ where }),
    ]);
    return paginate(data, total, page, pageSize);
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.prisma.product.findFirst({ where: { id } });
    if (!product) throw new NotFoundException('Producto no encontrado');
    return product;
  }

  async update(id: string, dto: UpdateProductInput): Promise<Product> {
    await this.findOne(id);
    const data: Prisma.ProductUpdateInput = {};
    if (dto.codigo !== undefined) data.codigo = dto.codigo;
    if (dto.nombre !== undefined) data.nombre = dto.nombre;
    if (dto.descripcion !== undefined) data.descripcion = dto.descripcion;
    if (dto.unidadMedida !== undefined) data.unidadMedida = dto.unidadMedida;
    if (dto.precioUnitario !== undefined) data.precioUnitario = new Prisma.Decimal(dto.precioUnitario);
    if (dto.alicuotaIva !== undefined) data.alicuotaIva = new Prisma.Decimal(dto.alicuotaIva);
    if (dto.rnpa !== undefined) data.rnpa = dto.rnpa;
    if (dto.codigoBarras !== undefined) data.codigoBarras = dto.codigoBarras;
    if (dto.valorNutricional !== undefined) {
      data.valorNutricional = dto.valorNutricional as Prisma.InputJsonValue;
    }
    if (dto.activo !== undefined) data.activo = dto.activo;
    if (dto.stockMinimo !== undefined) data.stockMinimo = new Prisma.Decimal(dto.stockMinimo);

    try {
      return await this.prisma.product.update({ where: { id }, data });
    } catch (e) {
      throw this.translateError(e);
    }
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.product.delete({ where: { id } });
  }

  private translateError(e: unknown): Error {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return new ConflictException('Ya existe un producto con ese codigo');
    }
    return e as Error;
  }
}
