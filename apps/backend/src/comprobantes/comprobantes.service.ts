import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  calcularTotales,
  TIPO_COMPROBANTE_META,
  type CreateComprobanteInput,
  type ComprobanteQuery,
  type Paginated,
} from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

const listInclude = {
  businessEntity: { select: { id: true, razonSocial: true } },
  puntoDeVenta: { select: { numero: true } },
} satisfies Prisma.ComprobanteInclude;

const detailInclude = {
  items: true,
  businessEntity: true,
  puntoDeVenta: true,
  remitoViaje: true,
  comprobanteAsociado: { select: { id: true, tipo: true, numero: true } },
} satisfies Prisma.ComprobanteInclude;

@Injectable()
export class ComprobantesService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async create(dto: CreateComprobanteInput) {
    const D = Prisma.Decimal;
    const meta = TIPO_COMPROBANTE_META[dto.tipo];

    // Validaciones de negocio.
    const entity = await this.prisma.businessEntity.findFirst({
      where: { id: dto.businessEntityId },
    });
    if (!entity) throw new BadRequestException('Cliente/proveedor inexistente');
    if (meta.clase === 'VENTA' && !entity.esCliente) {
      throw new BadRequestException('El tercero no es cliente');
    }
    if (meta.clase === 'COMPRA' && !entity.esProveedor) {
      throw new BadRequestException('El tercero no es proveedor');
    }
    if (meta.requiereAsociado && !dto.comprobanteAsociadoId) {
      throw new BadRequestException('Debe indicar el comprobante asociado');
    }
    if (meta.numeraInterno && !dto.puntoDeVentaId) {
      throw new BadRequestException('Debe indicar el punto de venta');
    }

    // Totales: el backend es la autoridad. IVA incluido en comprobantes "B".
    const totales = calcularTotales(dto.items, { ivaIncluido: meta.letra === 'B' });

    return this.prisma.$transaction(async (tx) => {
      // Numeracion interna atomica (correlativo por PDV + tipo).
      let numero: number | null = null;
      if (meta.numeraInterno && dto.puntoDeVentaId) {
        const seq = await tx.comprobanteSequence.upsert({
          where: {
            puntoDeVentaId_tipo: { puntoDeVentaId: dto.puntoDeVentaId, tipo: dto.tipo },
          },
          create: { puntoDeVentaId: dto.puntoDeVentaId, tipo: dto.tipo, ultimoNumero: 1 },
          update: { ultimoNumero: { increment: 1 } },
        });
        numero = seq.ultimoNumero;
      }

      const comprobante = await tx.comprobante.create({
        data: {
          tipo: dto.tipo,
          clase: meta.clase,
          puntoDeVentaId: meta.numeraInterno ? dto.puntoDeVentaId : null,
          numero,
          numeroExterno: dto.numeroExterno ?? null,
          fecha: dto.fecha,
          businessEntityId: dto.businessEntityId,
          comprobanteAsociadoId: dto.comprobanteAsociadoId ?? null,
          observaciones: dto.observaciones ?? null,
          subtotal: new D(totales.subtotal),
          iva: new D(totales.iva),
          total: new D(totales.total),
          items: {
            create: totales.items.map((it, i) => ({
              productId: dto.items[i].productId ?? null,
              descripcion: dto.items[i].descripcion,
              cantidad: new D(it.cantidad),
              precioUnitario: new D(it.precioUnitario),
              alicuotaIva: new D(it.alicuotaIva),
              subtotal: new D(it.subtotal),
              ivaImporte: new D(it.ivaImporte),
              total: new D(it.total),
            })),
          },
          ...(meta.requiereRemitoViaje || dto.remitoViaje
            ? {
                remitoViaje: {
                  create: {
                    transportista: dto.remitoViaje?.transportista ?? null,
                    patente: dto.remitoViaje?.patente ?? null,
                    destino: dto.remitoViaje?.destino ?? null,
                  },
                },
              }
            : {}),
        },
        include: detailInclude,
      });

      // Impacto en la cuenta corriente del tercero (DEBE/HABER segun el tipo).
      if (meta.efectoCC) {
        const nro = meta.numeraInterno ? `${numero ?? ''}` : (dto.numeroExterno ?? '');
        await tx.movimientoCuentaCorriente.create({
          data: {
            businessEntityId: dto.businessEntityId,
            fecha: dto.fecha,
            descripcion: `${meta.label} ${nro}`.trim(),
            debe: meta.efectoCC === 'DEBE' ? new D(totales.total) : new D(0),
            haber: meta.efectoCC === 'HABER' ? new D(totales.total) : new D(0),
            comprobanteId: comprobante.id,
          },
        });
      }

      // Impacto en stock: venta descuenta (EGRESO), compra/NC ingresa (INGRESO).
      // Solo los items con producto asociado afectan stock.
      if (meta.efectoStock) {
        for (let i = 0; i < dto.items.length; i++) {
          const productId = dto.items[i].productId;
          if (!productId) continue;
          const cantidad = new D(totales.items[i].cantidad);
          const signed = meta.efectoStock === 'EGRESO' ? cantidad.negated() : cantidad;
          const prod = await tx.product.update({
            where: { id: productId },
            data: { stock: { increment: signed } },
          });
          await tx.movimientoStock.create({
            data: {
              productId,
              fecha: dto.fecha,
              tipo: meta.efectoStock,
              cantidad,
              stockResultante: prod.stock,
              descripcion: `${meta.label} ${numero ?? dto.numeroExterno ?? ''}`.trim(),
              comprobanteId: comprobante.id,
            },
          });
        }
      }

      return comprobante;
    });
  }

  async findAll(query: ComprobanteQuery): Promise<Paginated<Prisma.ComprobanteGetPayload<{ include: typeof listInclude }>>> {
    const where: Prisma.ComprobanteWhereInput = {};
    if (query.tipo) where.tipo = query.tipo;
    if (query.clase) where.clase = query.clase;
    if (query.estado) where.estado = query.estado;
    if (query.businessEntityId) where.businessEntityId = query.businessEntityId;
    if (query.desde || query.hasta) {
      where.fecha = {};
      if (query.desde) where.fecha.gte = query.desde;
      if (query.hasta) where.fecha.lte = query.hasta;
    }

    const { skip, take } = toPrismaPagination(query.page, query.pageSize);
    const [data, total] = await Promise.all([
      this.prisma.comprobante.findMany({
        where,
        include: listInclude,
        orderBy: { fecha: 'desc' },
        skip,
        take,
      }),
      this.prisma.comprobante.count({ where }),
    ]);
    return paginate(data, total, query.page, query.pageSize);
  }

  async findOne(id: string) {
    const comprobante = await this.prisma.comprobante.findFirst({
      where: { id },
      include: detailInclude,
    });
    if (!comprobante) throw new NotFoundException('Comprobante no encontrado');
    return comprobante;
  }

  async anular(id: string, motivo?: string) {
    const D = Prisma.Decimal;
    const comprobante = await this.findOne(id);
    if (comprobante.estado === 'ANULADO') {
      throw new BadRequestException('El comprobante ya esta anulado');
    }
    const meta = TIPO_COMPROBANTE_META[comprobante.tipo];

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.comprobante.update({
        where: { id },
        data: { estado: 'ANULADO', motivoAnulacion: motivo ?? null },
        include: detailInclude,
      });

      // Reversa del impacto en cuenta corriente (invierte DEBE/HABER).
      if (meta.efectoCC) {
        await tx.movimientoCuentaCorriente.create({
          data: {
            businessEntityId: comprobante.businessEntityId,
            fecha: new Date(),
            descripcion: `Anulacion ${meta.label}`,
            debe: meta.efectoCC === 'HABER' ? new D(comprobante.total) : new D(0),
            haber: meta.efectoCC === 'DEBE' ? new D(comprobante.total) : new D(0),
            comprobanteId: comprobante.id,
          },
        });
      }
      // Reversa de stock (invierte el efecto del comprobante).
      if (meta.efectoStock) {
        for (const it of comprobante.items) {
          if (!it.productId) continue;
          const signed = meta.efectoStock === 'EGRESO' ? it.cantidad : new D(it.cantidad).negated();
          const prod = await tx.product.update({
            where: { id: it.productId },
            data: { stock: { increment: signed } },
          });
          await tx.movimientoStock.create({
            data: {
              productId: it.productId,
              fecha: new Date(),
              tipo: meta.efectoStock === 'EGRESO' ? 'INGRESO' : 'EGRESO',
              cantidad: it.cantidad,
              stockResultante: prod.stock,
              descripcion: `Anulacion ${meta.label}`,
              comprobanteId: comprobante.id,
            },
          });
        }
      }

      return updated;
    });
  }
}
