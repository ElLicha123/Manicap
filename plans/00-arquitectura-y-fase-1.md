# Plan de Implementación — ERP Manicap

## Arquitectura base + Fase 1 (Auth/Usuarios/Roles/Auditoría · ABM Clientes-Proveedores · ABM Productos)

> **Cómo usar este plan:** cada *Fase* está pensada para ejecutarse en un contexto/chat nuevo y es autocontenida. Ejecutar las fases en orden. No avanzar a la siguiente fase hasta que el *Checklist de verificación* de la fase actual pase completo.

---

## Contexto del proyecto

ERP para empresa agroindustrial/alimenticia en Argentina. El sistema completo incluirá comprobantes (Factura A, Remitos B, NC/ND, cobros/pagos), cuentas corrientes, control de stock, liquidación de horas, cartas de porte y liquidación de granos, e integración fiscal con **ARCA (ex AFIP)**.

**Decisiones ya tomadas:**
- Backend **separado** del frontend.
- Integración ARCA → **Fase 2** (no entra en este plan), pero la arquitectura debe dejar un módulo `fiscal` aislado y previsto.
- Uso principal: web de oficina (responsive, sin app nativa).
- Equipo chico con experiencia.

**Alcance de ESTE plan (Fase 1):**
1. Andamiaje (scaffolding) del monorepo + tooling.
2. Infraestructura core del backend (Prisma, config, capa `common`: filtros, interceptores, guards, patrones base).
3. Auth (JWT access + refresh) + Usuarios + Roles/Permisos granulares.
4. Auditoría transversal (qué usuario hizo qué).
5. ABM Clientes/Proveedores.
6. ABM Productos.
7. Base del frontend (Next.js: login, layout, cliente HTTP, guard de rutas).
8. Pantallas ABM en el frontend.
9. Verificación final.

---

## Principios de arquitectura (NO romper)

1. **Monolito modular**, no microservicios. Un módulo NestJS por dominio. Si un módulo crece, se extrae después.
2. **Contrato único de tipos**: los DTOs/validaciones viven en `packages/shared` como esquemas **Zod**. Back y front consumen el mismo esquema → cero drift.
3. **Auditoría y soft-delete desde el día 1**. Nada se borra físicamente en entidades de negocio: se marca `deletedAt`. Toda escritura registra `createdBy`/`updatedBy`.
4. **RBAC por permisos**, no por roles hardcodeados. Los endpoints exigen *permisos* (`clientes:create`), los roles agrupan permisos.
5. **La lógica de dominio vive en services**, los controllers solo orquestan HTTP. Nada de lógica de negocio en controllers.
6. **Inmutabilidad de IDs y trazabilidad**: toda entidad de negocio extiende un patrón base con `id` (cuid/uuid), timestamps y campos de auditoría.

---

## Stack y versiones (objetivo)

| Pieza | Tecnología | Versión objetivo |
|---|---|---|
| Runtime | Node.js | 24.x (instalado: 24.14.1) |
| Gestor monorepo | npm workspaces | npm 11.x (instalado) |
| Backend | NestJS | 11.x |
| ORM | Prisma | 6.x |
| Base de datos | PostgreSQL | 16.x (vía Docker) |
| Validación | Zod + nestjs-zod | Zod 3.x |
| Auth | @nestjs/jwt + passport-jwt + argon2 | actuales |
| Frontend | Next.js (App Router) | 15.x |
| UI | TailwindCSS + shadcn/ui | actuales |
| Forms | react-hook-form + @hookform/resolvers (zod) | actuales |
| Data fetching | TanStack Query | 5.x |
| Contenedores | Docker / docker-compose | 29.x (instalado) |

---

# FASE 0 — Discovery de APIs y "APIs permitidas"

**Objetivo:** antes de codear, dejar fijadas las APIs reales y los anti-patrones, para que las fases siguientes COPIEN patrones en vez de inventarlos.

### Acción
Leer la documentación oficial (versiones de arriba) y confirmar firmas reales de:

- **NestJS 11**: `@nestjs/common` decorators (`@Module`, `@Injectable`, `@Controller`, `@UseGuards`, `@SetMetadata`), `APP_GUARD`/`APP_INTERCEPTOR`/`APP_FILTER` providers, `ExecutionContext`, `CanActivate`, `NestInterceptor`, `ExceptionFilter`. Config con `@nestjs/config`.
- **Prisma 6**: `schema.prisma` syntax, `PrismaClient`, middleware/Client Extensions (`$extends`) para soft-delete y auditoría, `prisma migrate dev`, `prisma generate`.
- **nestjs-zod**: `createZodDto`, `ZodValidationPipe`, integración con `class` DTOs.
- **@nestjs/jwt + passport-jwt**: `JwtModule.registerAsync`, `PassportStrategy(Strategy)`, `JwtAuthGuard`.
- **argon2**: `hash` / `verify`.
- **Next.js 15 App Router**: Server vs Client Components, `middleware.ts` para protección de rutas, route handlers.
- **TanStack Query 5**: `QueryClient`, `useQuery`, `useMutation`, `invalidateQueries`.
- **shadcn/ui**: comando `npx shadcn@latest init` y `add`.

### Salida (escribir en `plans/_apis-permitidas.md`)
- Lista de "APIs permitidas" con cita a la doc consultada (URL + sección).
- Lista de anti-patrones detectados (métodos/params que NO existen o están deprecados en estas versiones — p.ej. confirmar si Prisma `$use` middleware sigue recomendado o si conviene Client Extensions `$extends`).

### Checklist de verificación
- [ ] `plans/_apis-permitidas.md` existe y cita fuentes.
- [ ] Confirmado el patrón de soft-delete/auditoría en Prisma 6 (middleware vs `$extends`).
- [ ] Confirmado patrón de validación con nestjs-zod en Nest 11.

> **Anti-patrón guard:** no asumir firmas de memoria. Si una API no se confirmó en doc, marcarla como "pendiente de verificar" y no usarla en fases siguientes hasta confirmar.

---

# FASE 1 — Andamiaje del monorepo + tooling

**Objetivo:** estructura de carpetas, workspaces, linting, formato, y Docker de Postgres corriendo.

### Estructura objetivo
```
Manicap/
├─ apps/
│  ├─ backend/          # NestJS
│  └─ frontend/         # Next.js
├─ packages/
│  └─ shared/           # Zod schemas, enums y tipos compartidos (back + front)
├─ docker-compose.yml   # Postgres (+ pgAdmin opcional)
├─ package.json         # root, npm workspaces
├─ .editorconfig
├─ .gitignore
├─ .env.example
└─ README.md
```

### Tareas
1. `git init` en la raíz.
2. Root `package.json` con `"workspaces": ["apps/*", "packages/*"]` y scripts: `dev:back`, `dev:front`, `db:up`, `db:down`.
3. `packages/shared`: paquete TS con build via `tsup` o `tsc`. Exporta enums/zod schemas. Otros workspaces lo referencian como `@manicap/shared`.
4. `apps/backend`: `nest new` (o scaffolding manual) con NestJS 11, TypeScript estricto.
5. `apps/frontend`: `create-next-app` (App Router, TS, Tailwind, ESLint).
6. `docker-compose.yml` con servicio `postgres:16` (volumen persistente, puerto 5432, credenciales por env).
7. `.env.example` con `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL`, `PORT`, `FRONTEND_URL`.
8. ESLint + Prettier compartidos; `tsconfig.base.json` en la raíz extendido por cada app.

### Checklist de verificación
- [ ] `npm install` en la raíz instala los tres workspaces sin error.
- [ ] `docker compose up -d` levanta Postgres y se puede conectar (`docker compose ps` healthy).
- [ ] `npm run dev:back` levanta NestJS en `/` (health check responde).
- [ ] `npm run dev:front` levanta Next.js y muestra la home.
- [ ] `packages/shared` se importa desde backend y frontend sin error de tipos.

> **Anti-patrón guard:** no mezclar dependencias de back y front en el `package.json` raíz salvo dev-tools transversales (eslint/prettier/typescript).

---

# FASE 2 — Infraestructura core del backend

**Objetivo:** la base sobre la que se montan TODOS los módulos de dominio. Sin esto, ningún módulo de negocio se construye.

### Tareas

**2.1 Config tipada**
- `@nestjs/config` con validación de env mediante Zod (un `env.validation.ts`). Falla al arrancar si falta una env.

**2.2 Prisma**
- `PrismaModule` global + `PrismaService` (extiende `PrismaClient`, conecta en `onModuleInit`).
- `schema.prisma` inicial con el patrón base de campos de auditoría y soft-delete (ver modelo de datos abajo).
- Migración inicial vacía + `prisma generate`.

**2.3 Capa `common`** (`apps/backend/src/common/`)
- `AllExceptionsFilter` (`APP_FILTER`): formato de error JSON uniforme `{ statusCode, message, code, timestamp, path }`.
- `ZodValidationPipe` global (de `nestjs-zod`) para validar todos los DTOs.
- `TransformResponseInterceptor` (opcional): envoltura uniforme de respuestas `{ data, meta }`.
- Decorators base: `@CurrentUser()` (extrae user del request), `@Public()` (marca endpoints sin auth).
- Tipos de paginación: `PaginationQueryDto` (Zod) y helper `paginate()`.

**2.4 Patrón de soft-delete + auditoría a nivel Prisma**
- Implementar con **Client Extensions (`$extends`)** o middleware (según lo confirmado en Fase 0):
  - `delete`/`deleteMany` en entidades de negocio → se traducen a `update { deletedAt: now() }`.
  - Reads excluyen por defecto `deletedAt != null`.
  - En cada `create`/`update`, inyectar `createdBy`/`updatedBy` desde el contexto de request (vía AsyncLocalStorage o pasándolo explícito en el service — decidir en Fase 0; **AsyncLocalStorage** es lo más limpio).

### Modelo de datos base (referencia para el schema)
Campos comunes a entidades de negocio:
```
id          String   @id @default(cuid())
createdAt   DateTime @default(now())
updatedAt   DateTime @updatedAt
createdById String?
updatedById String?
deletedAt   DateTime?   // soft delete
```

### Checklist de verificación
- [ ] Arrancar el backend sin `.env` completo FALLA con mensaje claro (validación Zod).
- [ ] `prisma migrate dev` corre y crea la DB.
- [ ] Un error lanzado en un controller sale con el formato JSON uniforme.
- [ ] Un `delete` de prueba marca `deletedAt` en vez de borrar la fila.
- [ ] Un `findMany` no devuelve filas con `deletedAt` seteado.

> **Anti-patrón guard:** NO poner lógica de soft-delete repetida en cada service. Centralizar en la extensión/middleware de Prisma.

---

# FASE 3 — Auth + Usuarios + Roles/Permisos

**Objetivo:** autenticación robusta y autorización por permisos granulares.

### Modelo de datos
```
User
  id, email (unique), passwordHash, fullName, isActive
  roles  Role[]  (relación M:N vía UserRole)

Role
  id, name (unique), description
  permissions Permission[] (M:N vía RolePermission)

Permission
  id, code (unique)   // ej: "clientes:create", "productos:read"
  description

// Tablas join: UserRole, RolePermission
RefreshToken
  id, userId, tokenHash, expiresAt, revokedAt
```
> Los permisos siguen la convención `recurso:accion` (`clientes:create|read|update|delete`, `usuarios:*`, etc.). Definir un enum de permisos en `packages/shared`.

### Tareas

**3.1 AuthModule**
- `POST /auth/login` → valida credenciales (argon2 `verify`), emite access token (corto, ~15m) + refresh token (largo, ~7d, persistido hasheado en `RefreshToken`).
- `POST /auth/refresh` → rota refresh token (revoca el anterior, emite nuevo par).
- `POST /auth/logout` → revoca el refresh token.
- `GET /auth/me` → devuelve usuario actual + sus permisos efectivos.
- `JwtStrategy` (passport-jwt) que carga el user y sus permisos en `request.user`.
- `JwtAuthGuard` global (`APP_GUARD`), con `@Public()` para excepciones.

**3.2 Autorización por permisos**
- Decorator `@RequirePermissions('clientes:create')`.
- `PermissionsGuard` (`APP_GUARD`) que lee metadata y compara contra los permisos efectivos del user.

**3.3 UsersModule**
- ABM de usuarios (crear con password hasheada, asignar roles, activar/desactivar). Borrado = soft delete + `isActive=false`.

**3.4 RolesModule / PermissionsModule**
- ABM de roles y asignación de permisos.
- **Seed**: script `prisma/seed.ts` que crea los permisos base, un rol `ADMIN` con todos los permisos, y un usuario admin inicial (credenciales por env).

### Checklist de verificación
- [ ] Login con credenciales correctas devuelve access+refresh; con incorrectas, 401.
- [ ] `GET /auth/me` con token válido devuelve permisos; sin token, 401.
- [ ] `refresh` rota el token y el anterior queda revocado (no reutilizable).
- [ ] Un endpoint con `@RequirePermissions('x:y')` rechaza (403) a un user sin ese permiso.
- [ ] `prisma db seed` crea permisos, rol ADMIN y usuario admin.
- [ ] Passwords nunca se devuelven en ninguna respuesta.

> **Anti-patrón guard:** NUNCA almacenar passwords ni refresh tokens en texto plano. NO chequear roles por nombre en los endpoints (chequear *permisos*).

---

# FASE 4 — Auditoría transversal

**Objetivo:** registrar automáticamente "qué usuario hizo qué", sin ensuciar cada service.

### Modelo de datos
```
AuditLog
  id, userId, action (CREATE|UPDATE|DELETE),
  entity (String), entityId (String),
  changes (Json, diff antes/después),
  ip, userAgent, createdAt
```

### Tareas
1. `AsyncLocalStorage` con el contexto de request (userId, ip, userAgent) seteado por un middleware/interceptor temprano.
2. Registro de auditoría en la extensión de Prisma: cada `create`/`update`/`delete` sobre entidades marcadas como auditables escribe un `AuditLog` con el diff.
3. Endpoint `GET /audit-logs` (paginado, filtrable por entity/user/fecha), protegido con permiso `auditoria:read`.

### Checklist de verificación
- [ ] Crear/editar/borrar un cliente genera un `AuditLog` con `userId` correcto y diff de cambios.
- [ ] `GET /audit-logs` lista y filtra correctamente.
- [ ] El `userId` registrado coincide con el del token usado.

> **Anti-patrón guard:** NO llamar manualmente a "crear auditoría" dentro de cada service de dominio. Debe ser automático vía la extensión/interceptor central.

---

# FASE 5 — ABM Clientes/Proveedores

**Objetivo:** primer módulo de dominio real, usando todos los patrones base.

### Decisión de modelado
Una entidad **único tercero comercial** con flags, porque en Argentina un mismo CUIT suele ser cliente y proveedor a la vez.

```
BusinessEntity (Tercero)
  id, razonSocial, nombreFantasia?,
  tipoDocumento (CUIT|CUIL|DNI), numeroDocumento (unique por tipo),
  condicionIva (RESPONSABLE_INSCRIPTO|MONOTRIBUTO|EXENTO|CONSUMIDOR_FINAL|NO_RESPONSABLE),
  esCliente Boolean, esProveedor Boolean,
  email?, telefono?, direccion?, localidad?, provincia?,
  // + campos base (auditoría/soft-delete)
```
> Definir los enums (`CondicionIva`, `TipoDocumento`) y el Zod schema en `packages/shared`.

### Tareas
1. `BusinessEntitiesModule`: controller + service + DTOs (Zod desde shared).
2. Endpoints: `POST`, `GET` (lista paginada + búsqueda por razón social/CUIT + filtro cliente/proveedor), `GET /:id`, `PATCH /:id`, `DELETE /:id` (soft).
3. Validaciones: CUIT con dígito verificador; documento único; al menos uno de `esCliente`/`esProveedor` en true.
4. Permisos: `clientes:create|read|update|delete`.

### Checklist de verificación
- [ ] CRUD completo funciona; DELETE es soft (no borra físicamente).
- [ ] Validación de CUIT inválido devuelve 400 con mensaje claro.
- [ ] Documento duplicado devuelve 409/400.
- [ ] La lista pagina, busca y filtra por cliente/proveedor.
- [ ] Cada operación queda registrada en AuditLog (verifica integración Fase 4).
- [ ] Endpoints rechazan a usuarios sin el permiso correspondiente.

> **Anti-patrón guard:** no duplicar el esquema de validación en back y front — usar el de `packages/shared`.

---

# FASE 6 — ABM Productos

**Objetivo:** segundo módulo de dominio. Dejar previstos los campos que pide el doc original (RNPA, valor nutricional, código de barras) sin implementar lógica fiscal todavía.

### Modelo de datos
```
Product
  id, codigo (unique, interno), nombre, descripcion?,
  unidadMedida (KG|UNIDAD|LITRO|...),
  precioUnitario Decimal, alicuotaIva Decimal,  // p/ futuro comprobantes
  // Campos del doc (opcionales en MVP):
  rnpa?, codigoBarras?, valorNutricional Json?,
  activo Boolean,
  // + campos base
```
> Usar `Decimal` (no Float) para todo lo monetario/cantidades. Definir enum `UnidadMedida` y Zod schema en `packages/shared`.

### Tareas
1. `ProductsModule`: controller + service + DTOs Zod.
2. CRUD con soft-delete, paginación y búsqueda por código/nombre.
3. Permisos `productos:create|read|update|delete`.

### Checklist de verificación
- [ ] CRUD completo; DELETE soft.
- [ ] Campos monetarios son `Decimal` y serializan correctamente (sin pérdida de precisión).
- [ ] Código duplicado rechazado.
- [ ] Auditoría y permisos funcionando.

> **Anti-patrón guard:** NO usar `Float`/`number` JS para dinero. NO implementar lógica fiscal/ARCA aquí.

---

# FASE 7 — Base del frontend (Next.js)

**Objetivo:** cimientos del front: auth, layout, cliente HTTP tipado y protección de rutas.

### Tareas
1. Estructura App Router: `app/(auth)/login`, `app/(dashboard)/...` con layout protegido.
2. **Cliente HTTP** (fetch wrapper o axios) que: adjunta access token, intercepta 401 → intenta `refresh` → reintenta; maneja el formato de error uniforme del backend.
3. **TanStack Query** provider + hooks base (`useAuth`, `useMe`).
4. **middleware.ts**: redirige a `/login` si no hay sesión.
5. Setup shadcn/ui + Tailwind; componentes base (Button, Input, Table, Toast, Form).
6. Pantalla de login funcional contra `/auth/login`; persistencia de sesión (cookies httpOnly preferible, o almacenamiento seguro del refresh).
7. **Guard de UI por permisos**: hook `useHasPermission(code)` + componente `<Can permission="...">` para ocultar/mostrar acciones.

### Checklist de verificación
- [ ] Login real contra el backend funciona y persiste sesión.
- [ ] Acceder a ruta protegida sin sesión redirige a `/login`.
- [ ] El access token expirado se refresca automáticamente sin desloguear al usuario.
- [ ] `<Can>` oculta acciones para las que el usuario no tiene permiso.

> **Anti-patrón guard:** los chequeos de permiso en el front son UX, NO seguridad. La autorización real SIEMPRE la hace el backend.

---

# FASE 8 — Pantallas ABM (frontend)

**Objetivo:** UI de gestión para los módulos de Fase 1.

### Tareas (por cada recurso: usuarios, roles, clientes/proveedores, productos)
1. Listado con tabla paginada + búsqueda + filtros (TanStack Query).
2. Formularios crear/editar con **react-hook-form + zodResolver** usando los **mismos schemas de `packages/shared`**.
3. Borrado con confirmación (soft delete).
4. Feedback de errores del backend mapeado a los campos del formulario.
5. Acciones condicionadas por permiso (`<Can>`).
6. (Opcional) Vista de Auditoría: tabla de `AuditLog` filtrable.

### Checklist de verificación
- [ ] Se puede crear/editar/listar/borrar clientes y productos desde la UI end-to-end.
- [ ] Errores de validación del backend se muestran en los campos correctos.
- [ ] La validación del front usa el schema compartido (cambiar el schema en `shared` afecta a ambos lados).
- [ ] Un usuario sin permiso no ve los botones de acción correspondientes.

---

# FASE 9 — Verificación final

### Tareas
1. **Recorrido end-to-end manual**: login admin → crear rol con permisos limitados → crear usuario con ese rol → loguear como ese usuario → confirmar que solo ve/hace lo permitido.
2. **Auditoría**: confirmar que todas las acciones del recorrido quedaron registradas con el usuario correcto.
3. **Tests**: 
   - Backend: tests e2e de auth (login/refresh/permisos) y de al menos un ABM (clientes).
   - Verificar soft-delete con test (la fila sigue existiendo con `deletedAt`).
4. **Grep de anti-patrones**:
   - No hay passwords/tokens en texto plano (`grep` de logs/respuestas).
   - No hay `Float` en campos monetarios del schema Prisma.
   - No hay chequeos de autorización por *nombre de rol* en controllers (deben ser por permiso).
   - No hay schemas de validación duplicados entre `apps/*` (deben venir de `packages/shared`).
5. **README**: instrucciones de levantado (docker compose, migraciones, seed, dev).

### Checklist de verificación final
- [ ] Recorrido e2e de roles/permisos pasa.
- [ ] Auditoría completa y correcta.
- [ ] Tests e2e en verde.
- [ ] Greps de anti-patrones sin hallazgos.
- [ ] README permite a alguien nuevo levantar todo desde cero.

---

## Lo que queda EXPLÍCITAMENTE fuera (Fases futuras)

- **Fase 2 (fiscal/ARCA):** módulo `fiscal` aislado → WSAA + WSFEv1 (factura electrónica A/B), manejo de certificados digitales, cartas de porte, certificación y liquidación de granos.
- Comprobantes (Factura A, Remito B + remito de viaje, NC/ND), cuentas corrientes, cobros/pagos, cheques.
- Control de stock (atado a comprobantes y cartas de porte).
- Liquidación de horas/sueldos.
- Portal de clientes, reportes mensuales, gestión de pedidos con alertas, avisos de vencimientos.

> La arquitectura de Fase 1 (módulos por dominio, contrato Zod compartido, auditoría/soft-delete/RBAC centralizados, `Decimal` para dinero) está diseñada para que estas fases se agreguen como módulos nuevos sin reescribir lo existente.
