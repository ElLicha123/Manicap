import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import { PERMISSIONS, chequeQuerySchema, updateChequeEstadoSchema } from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { ChequesService } from './cheques.service';

class ChequeQueryDto extends createZodDto(chequeQuerySchema) {}
class UpdateChequeEstadoDto extends createZodDto(updateChequeEstadoSchema) {}

@Controller('cheques')
export class ChequesController {
  constructor(private readonly service: ChequesService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CHEQUES_READ)
  findAll(@Query() query: ChequeQueryDto) {
    return this.service.findAll(query);
  }

  @Patch(':id/estado')
  @RequirePermissions(PERMISSIONS.CHEQUES_UPDATE)
  updateEstado(@Param('id') id: string, @Body() dto: UpdateChequeEstadoDto) {
    return this.service.updateEstado(id, dto);
  }
}
