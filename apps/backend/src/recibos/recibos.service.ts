import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  tipoReciboLabels,
  type CreateReciboInput,
  type ReciboQuery,
  type Paginated,
} from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

const D = Prisma.Decimal;

const listInclude = {
  businessEntity: { select: { id: true, razonSocial: true } },
} satisfies Prisma.ReciboInclude;

const detailInclude = {
  businessEntity: { select: { id: true, razonSocial: true } },
  medios: { include: { cheque: true } },
  imputaciones: {
    include: { comprobante: { select: { id: true, tipo: true, numero: true, numeroExterno: true } } },
  },
} satisfies Prisma.ReciboInclude;

@Injectable()
export class RecibosService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async create(dto: CreateReciboInput) {
    const entity = await this.prisma.businessEntity.findFirst({
      where: { id: dto.businessEntityId },
    });
    if (!entity) throw new BadRequestException('Cliente/proveedor inexistente');
    if (dto.tipo === 'COBRO' && !entity.esCliente) {
      throw new BadRequestException('El tercero no es cliente');
    }
    if (dto.tipo === 'PAGO' && !entity.esProveedor) {
      throw new BadRequestException('El tercero no es proveedor');
    }

    const total = dto.medios.reduce((acc, m) => acc.plus(m.importe), new D(0));

    return this.prisma.$transaction(async (tx) => {
      const seq = await tx.reciboSequence.upsert({
        where: { tipo: dto.tipo },
        create: { tipo: dto.tipo, ultimoNumero: 1 },
        update: { ultimoNumero: { increment: 1 } },
      });

      const recibo = await tx.recibo.create({
        data: {
          tipo: dto.tipo,
          numero: seq.ultimoNumero,
          fecha: dto.fecha,
          businessEntityId: dto.businessEntityId,
          total,
          observaciones: dto.observaciones ?? null,
        },
      });

      // Medios de pago (+ alta/uso de cheques).
      for (const m of dto.medios) {
        let chequeId: string | null = null;
        if (m.medio === 'CHEQUE') {
          if (dto.tipo === 'COBRO') {
            if (!m.cheque) throw new BadRequestException('Faltan datos del cheque recibido');
            const chq = await tx.cheque.create({
              data: {
                numero: m.cheque.numero,
                banco: m.cheque.banco ?? null,
                importe: new D(m.importe),
                fechaEmision: m.cheque.fechaEmision ?? null,
                fechaVencimiento: m.cheque.fechaVencimiento ?? null,
                estado: 'EN_CARTERA',
                origen: 'RECIBIDO',
                businessEntityId: dto.businessEntityId,
                reciboIngresoId: recibo.id,
              },
            });
            chequeId = chq.id;
          } else if (m.chequeId) {
            // PAGO endosando un cheque en cartera.
            const existing = await tx.cheque.findFirst({ where: { id: m.chequeId } });
            if (!existing || existing.estado !== 'EN_CARTERA') {
              throw new BadRequestException('El cheque no esta disponible en cartera');
            }
            await tx.cheque.update({
              where: { id: m.chequeId },
              data: { estado: 'ENTREGADO', reciboEgresoId: recibo.id },
            });
            chequeId = m.chequeId;
          } else {
            // PAGO con cheque propio.
            if (!m.cheque) throw new BadRequestException('Faltan datos del cheque propio');
            const chq = await tx.cheque.create({
              data: {
                numero: m.cheque.numero,
                banco: m.cheque.banco ?? null,
                importe: new D(m.importe),
                fechaEmision: m.cheque.fechaEmision ?? null,
                fechaVencimiento: m.cheque.fechaVencimiento ?? null,
                estado: 'ENTREGADO',
                origen: 'PROPIO',
                businessEntityId: dto.businessEntityId,
                reciboEgresoId: recibo.id,
              },
            });
            chequeId = chq.id;
          }
        }
        await tx.reciboMedioPago.create({
          data: { reciboId: recibo.id, medio: m.medio, importe: new D(m.importe), chequeId },
        });
      }

      // Imputaciones a comprobantes (opcional, informativas).
      if (dto.imputaciones?.length) {
        await tx.reciboImputacion.createMany({
          data: dto.imputaciones.map((im) => ({
            reciboId: recibo.id,
            comprobanteId: im.comprobanteId,
            importe: new D(im.importe),
          })),
        });
      }

      // Impacto en cuenta corriente: COBRO -> HABER, PAGO -> DEBE.
      await tx.movimientoCuentaCorriente.create({
        data: {
          businessEntityId: dto.businessEntityId,
          fecha: dto.fecha,
          descripcion: `${tipoReciboLabels[dto.tipo]} N° ${seq.ultimoNumero}`,
          debe: dto.tipo === 'PAGO' ? total : new D(0),
          haber: dto.tipo === 'COBRO' ? total : new D(0),
          reciboId: recibo.id,
        },
      });

      return tx.recibo.findUniqueOrThrow({ where: { id: recibo.id }, include: detailInclude });
    });
  }

  async findAll(query: ReciboQuery): Promise<Paginated<Prisma.ReciboGetPayload<{ include: typeof listInclude }>>> {
    const where: Prisma.ReciboWhereInput = {};
    if (query.tipo) where.tipo = query.tipo;
    if (query.estado) where.estado = query.estado;
    if (query.businessEntityId) where.businessEntityId = query.businessEntityId;
    if (query.desde || query.hasta) {
      where.fecha = {};
      if (query.desde) where.fecha.gte = query.desde;
      if (query.hasta) where.fecha.lte = query.hasta;
    }
    const { skip, take } = toPrismaPagination(query.page, query.pageSize);
    const [data, total] = await Promise.all([
      this.prisma.recibo.findMany({ where, include: listInclude, orderBy: { fecha: 'desc' }, skip, take }),
      this.prisma.recibo.count({ where }),
    ]);
    return paginate(data, total, query.page, query.pageSize);
  }

  async findOne(id: string) {
    const recibo = await this.prisma.recibo.findFirst({ where: { id }, include: detailInclude });
    if (!recibo) throw new NotFoundException('Recibo no encontrado');
    return recibo;
  }

  async anular(id: string, motivo?: string) {
    const recibo = await this.prisma.recibo.findFirst({
      where: { id },
      include: { chequesIngreso: true, chequesEgreso: true },
    });
    if (!recibo) throw new NotFoundException('Recibo no encontrado');
    if (recibo.estado === 'ANULADO') throw new BadRequestException('El recibo ya esta anulado');

    // Un cheque recibido que ya salio de cartera no permite anular el cobro.
    for (const chq of recibo.chequesIngreso) {
      if (chq.estado !== 'EN_CARTERA') {
        throw new BadRequestException(
          'No se puede anular: un cheque recibido ya fue utilizado o depositado',
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.recibo.update({
        where: { id },
        data: { estado: 'ANULADO', motivoAnulacion: motivo ?? null },
        include: detailInclude,
      });

      // Reversa del impacto en CC (invierte DEBE/HABER).
      await tx.movimientoCuentaCorriente.create({
        data: {
          businessEntityId: recibo.businessEntityId,
          fecha: new Date(),
          descripcion: `Anulacion ${tipoReciboLabels[recibo.tipo]} N° ${recibo.numero}`,
          debe: recibo.tipo === 'COBRO' ? recibo.total : new D(0),
          haber: recibo.tipo === 'PAGO' ? recibo.total : new D(0),
          reciboId: recibo.id,
        },
      });

      // Cheques recibidos en este cobro -> se anulan (siguen en cartera).
      for (const chq of recibo.chequesIngreso) {
        await tx.cheque.delete({ where: { id: chq.id } });
      }
      // Cheques entregados en este pago -> propios se anulan; recibidos vuelven a cartera.
      for (const chq of recibo.chequesEgreso) {
        if (chq.origen === 'PROPIO') {
          await tx.cheque.delete({ where: { id: chq.id } });
        } else {
          await tx.cheque.update({
            where: { id: chq.id },
            data: { estado: 'EN_CARTERA', reciboEgresoId: null },
          });
        }
      }

      return updated;
    });
  }
}
