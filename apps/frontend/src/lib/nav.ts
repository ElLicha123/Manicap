import { PERMISSIONS } from '@manicap/shared';

/** Items del menu lateral. `permission` undefined = visible siempre. */
export interface NavItem {
  href: string;
  label: string;
  permission?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Inicio' },
  { href: '/usuarios', label: 'Usuarios', permission: PERMISSIONS.USUARIOS_READ },
  { href: '/roles', label: 'Roles', permission: PERMISSIONS.ROLES_READ },
  { href: '/clientes', label: 'Clientes / Proveedores', permission: PERMISSIONS.CLIENTES_READ },
  { href: '/productos', label: 'Productos', permission: PERMISSIONS.PRODUCTOS_READ },
  { href: '/auditoria', label: 'Auditoria', permission: PERMISSIONS.AUDITORIA_READ },
];
