import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import { PERMISSIONS, createPuntoVentaSchema, updatePuntoVentaSchema } from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { PaginationQueryDto } from '../common/pagination/pagination';
import { PuntosVentaService } from './puntos-venta.service';

class CreatePuntoVentaDto extends createZodDto(createPuntoVentaSchema) {}
class UpdatePuntoVentaDto extends createZodDto(updatePuntoVentaSchema) {}

@Controller('puntos-venta')
export class PuntosVentaController {
  constructor(private readonly service: PuntosVentaService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.PUNTOS_VENTA_CREATE)
  create(@Body() dto: CreatePuntoVentaDto) {
    return this.service.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.PUNTOS_VENTA_READ)
  findAll(@Query() query: PaginationQueryDto) {
    return this.service.findAll(query.page, query.pageSize, query.search);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PUNTOS_VENTA_READ)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PUNTOS_VENTA_UPDATE)
  update(@Param('id') id: string, @Body() dto: UpdatePuntoVentaDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PUNTOS_VENTA_DELETE)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
