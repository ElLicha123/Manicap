import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import { PERMISSIONS, createAsientoSchema, asientoQuerySchema } from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { AsientosService } from './asientos.service';

class CreateAsientoDto extends createZodDto(createAsientoSchema) {}
class AsientoQueryDto extends createZodDto(asientoQuerySchema) {}

@Controller('asientos')
export class AsientosController {
  constructor(private readonly service: AsientosService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.CONTABILIDAD_ASIENTOS)
  create(@Body() dto: CreateAsientoDto) {
    return this.service.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.CONTABILIDAD_READ)
  findAll(@Query() query: AsientoQueryDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.CONTABILIDAD_READ)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }
}
