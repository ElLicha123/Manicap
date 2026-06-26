import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import type { PermissionCode } from '@manicap/shared';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { REQUIRE_PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';

/**
 * Guard global de autorizacion. Verifica que el usuario autenticado tenga
 * TODOS los permisos exigidos por @RequirePermissions. Si el endpoint no
 * declara permisos, deja pasar (la autenticacion ya la cubrio JwtAuthGuard).
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<PermissionCode[]>(
      REQUIRE_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!required || required.length === 0) return true;

    const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const userPermissions = new Set(request.user?.permissions ?? []);

    const missing = required.filter((p) => !userPermissions.has(p));
    if (missing.length > 0) {
      throw new ForbiddenException(`Faltan permisos: ${missing.join(', ')}`);
    }
    return true;
  }
}
