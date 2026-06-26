/**
 * Claves del contexto de request (AsyncLocalStorage via nestjs-cls).
 *
 * El userId lo setea el guard de auth (Fase 3); ip/userAgent los setea el
 * middleware de ClsModule (ver app.module.ts). La extension de Prisma lee
 * userId para completar createdById/updatedById de forma automatica.
 */
export const CLS_USER_ID = 'userId';
export const CLS_IP = 'ip';
export const CLS_USER_AGENT = 'userAgent';
