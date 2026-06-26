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
import { PERMISSIONS } from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { BusinessEntitiesService } from './business-entities.service';
import {
  BusinessEntityQueryDto,
  CreateBusinessEntityDto,
  UpdateBusinessEntityDto,
} from './dto/business-entities.dto';

@Controller('business-entities')
export class BusinessEntitiesController {
  constructor(private readonly service: BusinessEntitiesService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.CLIENTES_CREATE)
  create(@Body() dto: CreateBusinessEntityDto) {
    return this.service.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.CLIENTES_READ)
  findAll(@Query() query: BusinessEntityQueryDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.CLIENTES_READ)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CLIENTES_UPDATE)
  update(@Param('id') id: string, @Body() dto: UpdateBusinessEntityDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.CLIENTES_DELETE)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
