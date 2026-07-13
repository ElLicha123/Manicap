import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import {
  PERMISSIONS,
  createComprobanteSchema,
  comprobanteQuerySchema,
  anularComprobanteSchema,
} from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { ComprobantesService } from './comprobantes.service';

class CreateComprobanteDto extends createZodDto(createComprobanteSchema) {}
class ComprobanteQueryDto extends createZodDto(comprobanteQuerySchema) {}
class AnularComprobanteDto extends createZodDto(anularComprobanteSchema) {}

@Controller('comprobantes')
export class ComprobantesController {
  constructor(private readonly service: ComprobantesService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.COMPROBANTES_CREATE)
  create(@Body() dto: CreateComprobanteDto) {
    return this.service.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.COMPROBANTES_READ)
  findAll(@Query() query: ComprobanteQueryDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.COMPROBANTES_READ)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post(':id/anular')
  @RequirePermissions(PERMISSIONS.COMPROBANTES_ANULAR)
  anular(@Param('id') id: string, @Body() dto: AnularComprobanteDto) {
    return this.service.anular(id, dto.motivo);
  }
}
