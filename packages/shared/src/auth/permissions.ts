/**
 * Catalogo central de permisos. Convencion: `recurso:accion`.
 * Los roles agrupan permisos; los endpoints exigen permisos (no roles).
 * Al agregar un modulo nuevo, sumar aca sus permisos y re-ejecutar el seed.
 */
export const PERMISSIONS = {
  // Usuarios
  USUARIOS_CREATE: 'usuarios:create',
  USUARIOS_READ: 'usuarios:read',
  USUARIOS_UPDATE: 'usuarios:update',
  USUARIOS_DELETE: 'usuarios:delete',

  // Roles
  ROLES_CREATE: 'roles:create',
  ROLES_READ: 'roles:read',
  ROLES_UPDATE: 'roles:update',
  ROLES_DELETE: 'roles:delete',

  // Permisos (solo lectura: el catalogo es estatico)
  PERMISOS_READ: 'permisos:read',

  // Auditoria
  AUDITORIA_READ: 'auditoria:read',

  // Clientes / Proveedores (terceros comerciales)
  CLIENTES_CREATE: 'clientes:create',
  CLIENTES_READ: 'clientes:read',
  CLIENTES_UPDATE: 'clientes:update',
  CLIENTES_DELETE: 'clientes:delete',

  // Productos
  PRODUCTOS_CREATE: 'productos:create',
  PRODUCTOS_READ: 'productos:read',
  PRODUCTOS_UPDATE: 'productos:update',
  PRODUCTOS_DELETE: 'productos:delete',
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** Lista de todos los codigos de permiso (usada por el seed). */
export const ALL_PERMISSIONS: PermissionCode[] = Object.values(PERMISSIONS);
