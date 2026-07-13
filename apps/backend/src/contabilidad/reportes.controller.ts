import { Controller, Get, Param, Query } from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import { PERMISSIONS, mayorQuerySchema, libroIvaQuerySchema } from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { ReportesService } from './reportes.service';

class MayorQueryDto extends createZodDto(mayorQuerySchema) {}
class LibroIvaQueryDto extends createZodDto(libroIvaQuerySchema) {}

@Controller('contabilidad')
export class ReportesController {
  constructor(private readonly service: ReportesService) {}

  @Get('mayor/:cuentaId')
  @RequirePermissions(PERMISSIONS.CONTABILIDAD_READ)
  mayor(@Param('cuentaId') cuentaId: string, @Query() query: MayorQueryDto) {
    return this.service.mayor(cuentaId, query);
  }

  @Get('balance')
  @RequirePermissions(PERMISSIONS.CONTABILIDAD_READ)
  balance() {
    return this.service.balance();
  }

  @Get('libro-iva')
  @RequirePermissions(PERMISSIONS.CONTABILIDAD_READ)
  libroIva(@Query() query: LibroIvaQueryDto) {
    return this.service.libroIva(query);
  }
}
