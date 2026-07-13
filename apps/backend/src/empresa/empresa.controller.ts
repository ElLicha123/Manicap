import { Body, Controller, Get, Put } from '@nestjs/common';
import { PERMISSIONS, companySchema } from '@manicap/shared';
import { createZodDto } from 'nestjs-zod';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { EmpresaService } from './empresa.service';

class CompanyDto extends createZodDto(companySchema) {}

@Controller('empresa')
export class EmpresaController {
  constructor(private readonly empresa: EmpresaService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.EMPRESA_READ)
  get() {
    return this.empresa.get();
  }

  @Put()
  @RequirePermissions(PERMISSIONS.EMPRESA_UPDATE)
  save(@Body() dto: CompanyDto) {
    return this.empresa.save(dto);
  }
}
