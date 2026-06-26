import { Controller, Get } from '@nestjs/common';
import { PERMISSIONS } from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';

@Controller('permissions')
export class PermissionsController {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  /** Catalogo completo de permisos (para construir roles en el front). */
  @Get()
  @RequirePermissions(PERMISSIONS.PERMISOS_READ)
  findAll() {
    return this.prisma.permission.findMany({
      select: { id: true, code: true, description: true },
      orderBy: { code: 'asc' },
    });
  }
}
