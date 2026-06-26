import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination.js';

export const auditAction = z.enum(['CREATE', 'UPDATE', 'DELETE']);
export type AuditAction = z.infer<typeof auditAction>;

/** Filtros de consulta del registro de auditoria. */
export const auditLogQuerySchema = paginationQuerySchema.extend({
  entity: z.string().trim().optional(),
  entityId: z.string().trim().optional(),
  userId: z.string().trim().optional(),
  action: auditAction.optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
});
export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;
