import { createZodDto } from 'nestjs-zod';
import { auditLogQuerySchema } from '@manicap/shared';

export class AuditLogQueryDto extends createZodDto(auditLogQuerySchema) {}
