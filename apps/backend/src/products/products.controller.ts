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
import { PaginationQueryDto } from '../common/pagination/pagination';
import { ProductsService } from './products.service';
import { CreateProductDto, UpdateProductDto } from './dto/products.dto';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.PRODUCTOS_CREATE)
  create(@Body() dto: CreateProductDto) {
    return this.products.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.PRODUCTOS_READ)
  findAll(@Query() query: PaginationQueryDto) {
    return this.products.findAll(query.page, query.pageSize, query.search);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PRODUCTOS_READ)
  findOne(@Param('id') id: string) {
    return this.products.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PRODUCTOS_UPDATE)
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.products.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PRODUCTOS_DELETE)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.products.remove(id);
  }
}
