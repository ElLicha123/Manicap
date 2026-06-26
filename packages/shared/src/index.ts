/**
 * @manicap/shared
 *
 * Contrato unico de tipos y validaciones (Zod) consumido por backend (NestJS)
 * y frontend (Next.js). Single source of truth: cambiar un schema aca afecta
 * ambos lados. NO duplicar validaciones en apps/*.
 */

export * from './common/pagination.js';
export * from './common/enums.js';
export * from './common/documento.js';
export * from './auth/permissions.js';
export * from './auth/auth.schemas.js';
export * from './users/users.schemas.js';
export * from './roles/roles.schemas.js';
export * from './audit/audit.schemas.js';
export * from './business-entities/business-entities.schemas.js';
export * from './products/products.schemas.js';
