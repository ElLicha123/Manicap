import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import {
  PERMISSIONS,
  createReciboSchema,
  reciboQuerySchema,
  anularReciboSchema,
} from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { RecibosService } from './recibos.service';

class CreateReciboDto extends createZodDto(createReciboSchema) {}
class ReciboQueryDto extends createZodDto(reciboQuerySchema) {}
class AnularReciboDto extends createZodDto(anularReciboSchema) {}

@Controller('recibos')
export class RecibosController {
  constructor(private readonly service: RecibosService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.RECIBOS_CREATE)
  create(@Body() dto: CreateReciboDto) {
    return this.service.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.RECIBOS_READ)
  findAll(@Query() query: ReciboQueryDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.RECIBOS_READ)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post(':id/anular')
  @RequirePermissions(PERMISSIONS.RECIBOS_ANULAR)
  anular(@Param('id') id: string, @Body() dto: AnularReciboDto) {
    return this.service.anular(id, dto.motivo);
  }
}
