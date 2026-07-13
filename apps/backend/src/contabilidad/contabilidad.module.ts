import { Module } from '@nestjs/common';
import { CuentasService } from './cuentas.service';
import { CuentasController } from './cuentas.controller';
import { AsientosService } from './asientos.service';
import { AsientosController } from './asientos.controller';
import { ReportesService } from './reportes.service';
import { ReportesController } from './reportes.controller';

@Module({
  controllers: [CuentasController, AsientosController, ReportesController],
  providers: [CuentasService, AsientosService, ReportesService],
})
export class ContabilidadModule {}
