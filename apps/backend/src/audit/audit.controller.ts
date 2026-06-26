import { Controller, Get, Query } from '@nestjs/common';
import { PERMISSIONS } from '@manicap/shared';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { AuditService } from './audit.service';
import { AuditLogQueryDto } from './dto/audit.dto';

@Controller('audit-logs')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.AUDITORIA_READ)
  findAll(@Query() query: AuditLogQueryDto) {
    return this.audit.findAll(query);
  }
}
