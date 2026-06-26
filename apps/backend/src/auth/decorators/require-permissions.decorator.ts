import { SetMetadata } from '@nestjs/common';
import type { PermissionCode } from '@manicap/shared';

/**
 * Exige uno o mas permisos para acceder al endpoint. El usuario debe tener
 * TODOS los permisos listados. Lo evalua el PermissionsGuard.
 * Uso: `@RequirePermissions(PERMISSIONS.USUARIOS_CREATE)`
 */
export const REQUIRE_PERMISSIONS_KEY = 'requirePermissions';
export const RequirePermissions = (...permissions: PermissionCode[]) =>
  SetMetadata(REQUIRE_PERMISSIONS_KEY, permissions);
