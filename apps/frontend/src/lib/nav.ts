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
  { href: '/stock', label: 'Stock', permission: PERMISSIONS.STOCK_READ },
  { href: '/comprobantes', label: 'Comprobantes', permission: PERMISSIONS.COMPROBANTES_READ },
  {
    href: '/cuentas-corrientes',
    label: 'Cuentas corrientes',
    permission: PERMISSIONS.CUENTAS_CORRIENTES_READ,
  },
  { href: '/recibos', label: 'Recibos', permission: PERMISSIONS.RECIBOS_READ },
  { href: '/cheques', label: 'Cheques', permission: PERMISSIONS.CHEQUES_READ },
  { href: '/contabilidad/plan-cuentas', label: 'Plan de cuentas', permission: PERMISSIONS.CONTABILIDAD_READ },
  { href: '/contabilidad/asientos', label: 'Asientos', permission: PERMISSIONS.CONTABILIDAD_READ },
  { href: '/contabilidad/mayor', label: 'Libro mayor', permission: PERMISSIONS.CONTABILIDAD_READ },
  { href: '/contabilidad/balance', label: 'Balance', permission: PERMISSIONS.CONTABILIDAD_READ },
  { href: '/contabilidad/libro-iva', label: 'Libro IVA', permission: PERMISSIONS.CONTABILIDAD_READ },
  { href: '/auditoria', label: 'Auditoria', permission: PERMISSIONS.AUDITORIA_READ },
  {
    href: '/configuracion/empresa',
    label: 'Empresa',
    permission: PERMISSIONS.EMPRESA_READ,
  },
  {
    href: '/configuracion/puntos-venta',
    label: 'Puntos de venta',
    permission: PERMISSIONS.PUNTOS_VENTA_READ,
  },
];
