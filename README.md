# ERP Manicap

Monorepo del sistema de gestión Manicap. Backend (NestJS) separado del frontend (Next.js), con un paquete de contrato compartido (Zod) y PostgreSQL.

## Estructura

```
Manicap/
├─ apps/
│  ├─ backend/    # API NestJS 11 (TypeScript)
│  └─ frontend/   # Next.js 15 (App Router, Tailwind v4)
├─ packages/
│  └─ shared/     # @manicap/shared: Zod schemas, enums y tipos (back + front)
├─ docker-compose.yml   # PostgreSQL 16
└─ plans/               # Planes de implementación por fase
```

## Requisitos

- Node.js >= 20 (probado con 24.x)
- Docker (para PostgreSQL)

## Puesta en marcha (primera vez)

```bash
# 1. Variables de entorno
cp .env.example .env
cp .env.example apps/backend/.env

# 2. Instalar dependencias (todos los workspaces)
npm install

# 3. Construir el paquete compartido (necesario para back y front)
npm run build:shared

# 4. Levantar PostgreSQL
npm run db:up

# 5. Aplicar migraciones y generar el cliente Prisma
npm run prisma:migrate --workspace=@manicap/backend

# 6. Sembrar permisos + rol ADMIN + usuario admin
npm run db:seed --workspace=@manicap/backend
```

Usuario admin inicial (configurable en `.env`): `admin@manicap.local` / `Admin1234!`

> Nota: PostgreSQL se expone en el puerto **15432** (el 5432/5433 estaban ocupados por otros proyectos y 55432 cae en un rango reservado de Windows). Configurable en `.env` (`POSTGRES_PORT`).

## Desarrollo

```bash
npm run dev:back     # API en http://localhost:3001/api
npm run dev:front    # Web en http://localhost:3000
```

Health check del backend: `GET http://localhost:3001/api/health`

## Scripts útiles (raíz)

| Script | Acción |
|---|---|
| `npm run build:shared` | Compila `@manicap/shared` (re-ejecutar tras cambiar schemas/enums) |
| `npm run dev:back` | Backend en modo watch |
| `npm run dev:front` | Frontend en modo dev |
| `npm run db:up` / `db:down` | Levanta / baja PostgreSQL |
| `npm run db:logs` | Logs de PostgreSQL |

Scripts del backend (con `--workspace=@manicap/backend`):

| Script | Acción |
|---|---|
| `prisma:migrate` | Crea/aplica migraciones (`prisma migrate dev`) |
| `prisma:generate` | Regenera el cliente Prisma |
| `prisma:studio` | Abre Prisma Studio |
| `smoke:prisma` | Valida soft-delete + auditoría contra la DB |
| `db:seed` | Siembra permisos + rol ADMIN + usuario admin |
| `test:e2e` | Tests end-to-end (auth, RBAC, soft-delete) — requiere DB arriba |

### API de auth (Fase 3)

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Devuelve `{ accessToken, refreshToken }` |
| POST | `/api/auth/refresh` | Rota el refresh token y emite un par nuevo |
| POST | `/api/auth/logout` | Revoca el refresh token |
| GET | `/api/auth/me` | Usuario actual + roles + permisos efectivos |

ABM protegido por permisos (`recurso:accion`): `/api/users`, `/api/roles`, `/api/permissions`.

Auditoría (Fase 4): `GET /api/audit-logs` (permiso `auditoria:read`), con filtros `entity`, `entityId`, `userId`, `action`, `dateFrom`, `dateTo` + paginación.

Clientes/Proveedores (Fase 5): `/api/business-entities` (permisos `clientes:*`). Filtros `tipo` (cliente/proveedor), `search` + paginación. Valida CUIT/CUIL/DNI y exige al menos un rol comercial.

Productos (Fase 6): `/api/products` (permisos `productos:*`). Montos en `Decimal` (sin pérdida de precisión), código único, campos RNPA / código de barra / valor nutricional. Búsqueda + paginación.

Configuración (Fase 10): `/api/empresa` (singleton, `empresa:*`) y `/api/puntos-venta` (`puntos-venta:*`).

Comprobantes (Fase 11): `/api/comprobantes` (`comprobantes:*`). Factura A, Remito B (con remito de viaje), NC/ND, factura de compra. Numeración correlativa transaccional por (punto de venta, tipo), totales/IVA en `Decimal`, anulación (no borrado), vista imprimible en el front.

Cuentas corrientes (Fase 12): `/api/cuentas-corrientes` (`cuentas-corrientes:read`). Resumen con saldos por tercero, extracto con saldo acumulado y filtros de fecha. Los movimientos se generan automáticamente desde los comprobantes (DEBE/HABER) dentro de la misma transacción; anular genera la reversa.

Recibos y cheques (Fase 13): `/api/recibos` (`recibos:*`) y `/api/cheques` (`cheques:read|update`). Cobros y pagos con medios (efectivo/transferencia/cheque), numeración correlativa por tipo, impacto automático en CC (COBRO→HABER, PAGO→DEBE) en la misma transacción. Cheques recibidos entran en cartera; en un pago se pueden endosar (pasan a entregados) o emitir cheques propios. Anular revierte CC y cheques.

Stock (Fase 14): `/api/stock` (`stock:read|ajustar`). Existencias por producto con alerta de bajo stock, kardex (historial) y movimientos manuales (ingreso/egreso/ajuste). Las ventas (Factura A/Remito B) descuentan stock y las compras/NC lo ingresan automáticamente dentro de la transacción del comprobante; anular revierte.

Contabilidad (Fase 15): `/api/cuentas-contables` (`contabilidad:cuentas`), `/api/asientos` (`contabilidad:asientos|read`) y `/api/contabilidad/{mayor,balance,libro-iva}` (`contabilidad:read`). Plan de cuentas (ABM), asientos manuales balanceados (débito=crédito), libro mayor con saldo acumulado, balance de sumas y saldos, y libro IVA ventas/compras derivado de los comprobantes.

## Estado

- **Fase 1 (andamiaje)**: ✅ monorepo, contrato compartido, backend, frontend y Postgres.
- **Fase 2 (infra core backend)**: ✅ config tipada con validación de entorno, Prisma con soft-delete y auditoría centralizados (Client Extensions + CLS), capa `common` (filtro de errores uniforme, validación Zod global, decorators, paginación).
- **Fase 3 (Auth + Usuarios + Roles/Permisos)**: ✅ JWT access+refresh con rotación, RBAC por permisos (guards globales), ABM de usuarios/roles, catálogo de permisos, seed inicial. Auditoría conectada: cada acción registra el usuario que la generó.
- **Fase 4 (Auditoría transversal)**: ✅ tabla `AuditLog` + registro automático con diff (CREATE/UPDATE/DELETE) desde la extensión de Prisma, endpoint `GET /audit-logs` con filtros. Campos sensibles (passwordHash) nunca se registran.
- **Fase 5 (ABM Clientes/Proveedores)**: ✅ entidad `BusinessEntity` (tercero cliente y/o proveedor), CRUD con validación de CUIT/CUIL/DNI, documento único, filtros por rol comercial. Usa todos los patrones base (soft-delete, auditoría, permisos, paginación).
- **Fase 6 (ABM Productos)**: ✅ entidad `Product` con montos `Decimal`, código único, campos RNPA/código de barra/valor nutricional, búsqueda. Mismo patrón base.
- **Fase 7 (base del frontend)**: ✅ login real, sesión con refresh token en cookie **httpOnly** (BFF con Route Handlers) + access token en memoria, `apiFetch` con refresh automático ante 401, `middleware.ts` que protege rutas, layout con navegación gateada por permisos (`<Can>`/`useHasPermission`), kit de UI base y TanStack Query.
- **Fase 8 (pantallas ABM)**: ✅ ABM completos de Usuarios, Roles (multiselección de permisos), Clientes/Proveedores y Productos (tablas con búsqueda/paginación + formularios modales con react-hook-form + schemas Zod compartidos), más la vista de Auditoría. Acciones gateadas por permiso y errores del backend mapeados a los campos.
- **Fase 9 (verificación final)**: ✅ recorrido e2e de roles/permisos + auditoría, **10 tests e2e en verde** (auth, RBAC, soft-delete), grep de anti-patrones sin hallazgos (sin `Float` en dinero, sin `passwordHash` en respuestas, autorización solo por permiso, sin schemas de dominio duplicados).

- **Fase 10 (configuración base)**: ✅ datos de empresa (singleton) y ABM de puntos de venta; tabla de numeración correlativa por comprobante.
- **Fase 11 (comprobantes)**: ✅ Factura A, Remito B (con remito de viaje), Notas de crédito/débito y facturas de compra. Numeración atómica transaccional por (PDV, tipo), cálculo de totales/IVA compartido front/back (`Decimal`), anulación en vez de borrado, vista imprimible. ARCA queda como fase futura (campos `cae` ya previstos, nullable).
- **Fase 12 (cuentas corrientes)**: ✅ ledger append-only por tercero alimentado automáticamente desde los comprobantes (DEBE/HABER en la misma transacción), extracto con saldo acumulado + filtros de fecha, resumen de saldos, vista imprimible. Anular un comprobante genera el movimiento de reversa.
- **Fase 13 (cobros, pagos y cheques)**: ✅ recibos de cobro/pago con medios (efectivo/transferencia/cheque) e imputación a comprobantes, numeración correlativa por tipo, impacto automático en CC (transaccional). Gestión de cheques en cartera → entregados (endoso) o propios, con estados (depositado/rechazado). Anular revierte CC y cheques.
- **Fase 14 (control de stock)**: ✅ existencias por producto con alerta de bajo stock, kardex y movimientos manuales (ingreso/egreso/ajuste). Ventas descuentan y compras/NC ingresan stock automáticamente dentro de la transacción del comprobante; anular revierte.
- **Fase 15 (contabilidad e impuestos)**: ✅ plan de cuentas (ABM), asientos manuales balanceados, libro mayor con saldo acumulado, balance de sumas y saldos, libro IVA ventas/compras (derivado de comprobantes). Los pagos de impuestos se registran como asientos manuales contra las cuentas del plan. _(La generación automática de asientos desde comprobantes/recibos queda como refinamiento futuro.)_

## Estado del MVP

Fundación (Fases 1–9) + configuración, comprobantes, cuentas corrientes, cobros/pagos, stock y contabilidad (Fases 10–15) completos.

**Próximas fases (roadmap):** empleados y liquidación de horas (16), pedidos y alertas (17), granos/cartas de porte (18), integración fiscal **ARCA** (19), portal de clientes (20), reportes (21).
