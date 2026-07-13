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
import { PERMISSIONS, createCuentaSchema, updateCuentaSchema } from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { PaginationQueryDto } from '../common/pagination/pagination';
import { CuentasService } from './cuentas.service';

class CreateCuentaDto extends createZodDto(createCuentaSchema) {}
class UpdateCuentaDto extends createZodDto(updateCuentaSchema) {}

@Controller('cuentas-contables')
export class CuentasController {
  constructor(private readonly service: CuentasService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.CONTABILIDAD_CUENTAS)
  create(@Body() dto: CreateCuentaDto) {
    return this.service.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.CONTABILIDAD_READ)
  findAll(@Query() query: PaginationQueryDto) {
    return this.service.findAll(query.page, query.pageSize, query.search);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.CONTABILIDAD_READ)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CONTABILIDAD_CUENTAS)
  update(@Param('id') id: string, @Body() dto: UpdateCuentaDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.CONTABILIDAD_CUENTAS)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
