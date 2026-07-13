import { Controller, Get, Param, Query } from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import { PERMISSIONS, ccResumenQuerySchema, ccMovimientosQuerySchema } from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CuentasCorrientesService } from './cuentas-corrientes.service';

class CcResumenQueryDto extends createZodDto(ccResumenQuerySchema) {}
class CcMovimientosQueryDto extends createZodDto(ccMovimientosQuerySchema) {}

@Controller('cuentas-corrientes')
export class CuentasCorrientesController {
  constructor(private readonly service: CuentasCorrientesService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CUENTAS_CORRIENTES_READ)
  resumen(@Query() query: CcResumenQueryDto) {
    return this.service.resumen(query);
  }

  @Get(':id/extracto')
  @RequirePermissions(PERMISSIONS.CUENTAS_CORRIENTES_READ)
  extracto(@Param('id') id: string, @Query() query: CcMovimientosQueryDto) {
    return this.service.extracto(id, query);
  }

  @Get(':id/saldo')
  @RequirePermissions(PERMISSIONS.CUENTAS_CORRIENTES_READ)
  saldo(@Param('id') id: string) {
    return this.service.saldo(id);
  }
}
