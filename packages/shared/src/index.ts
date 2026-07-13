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
export * from './config/config.schemas.js';
export * from './comprobantes/comprobantes.enums.js';
export * from './comprobantes/comprobantes.calc.js';
export * from './comprobantes/comprobantes.schemas.js';
export * from './cuentas-corrientes/cuentas-corrientes.schemas.js';
export * from './recibos/recibos.enums.js';
export * from './recibos/recibos.schemas.js';
export * from './cheques/cheques.schemas.js';
export * from './stock/stock.schemas.js';
export * from './contabilidad/contabilidad.schemas.js';
