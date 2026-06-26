import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

/** Usuario autenticado adjuntado al request por el JwtAuthGuard (Fase 3). */
export interface AuthUser {
  id: string;
  email: string;
  permissions: string[];
}

/**
 * Extrae el usuario autenticado del request.
 * Uso: `@CurrentUser() user: AuthUser` (o `@CurrentUser('id') id: string`).
 * En Fase 2 todavia no hay auth, por lo que sera undefined.
 */
export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const user = request.user;
    if (!user) return undefined;
    return data ? user[data] : user;
  },
);
