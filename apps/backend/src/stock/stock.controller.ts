import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import { PERMISSIONS, stockQuerySchema, movimientoStockSchema } from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { PaginationQueryDto } from '../common/pagination/pagination';
import { StockService } from './stock.service';

class StockQueryDto extends createZodDto(stockQuerySchema) {}
class MovimientoStockDto extends createZodDto(movimientoStockSchema) {}

@Controller('stock')
export class StockController {
  constructor(private readonly service: StockService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.STOCK_READ)
  listExistencias(@Query() query: StockQueryDto) {
    return this.service.listExistencias(query);
  }

  @Get(':productId/movimientos')
  @RequirePermissions(PERMISSIONS.STOCK_READ)
  kardex(@Param('productId') productId: string, @Query() query: PaginationQueryDto) {
    return this.service.kardex(productId, query.page, query.pageSize);
  }

  @Post('movimientos')
  @RequirePermissions(PERMISSIONS.STOCK_AJUSTAR)
  movimientoManual(@Body() dto: MovimientoStockDto) {
    return this.service.movimientoManual(dto);
  }
}
