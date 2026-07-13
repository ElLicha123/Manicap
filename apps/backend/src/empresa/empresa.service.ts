import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { CompanyInput } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';

const SINGLETON_ID = 'default';

@Injectable()
export class EmpresaService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  /** Devuelve los datos de la empresa (o null si aun no se configuraron). */
  get(): Promise<Prisma.CompanyGetPayload<object> | null> {
    return this.prisma.company.findFirst({ where: { id: SINGLETON_ID } });
  }

  /**
   * Guarda los datos (crea si no existen, actualiza si ya estan). Usamos
   * find + create/update (en vez de upsert) para que quede registrado en
   * la auditoria via la extension de Prisma.
   */
  async save(dto: CompanyInput): Promise<Prisma.CompanyGetPayload<object>> {
    const exists = await this.prisma.company.findFirst({ where: { id: SINGLETON_ID } });
    if (exists) {
      return this.prisma.company.update({ where: { id: SINGLETON_ID }, data: dto });
    }
    return this.prisma.company.create({ data: { id: SINGLETON_ID, ...dto } });
  }
}
