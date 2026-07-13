# Plan — Núcleo operativo: Comprobantes (Fases 10 y 11)

> Continuación del MVP de fundación (Fases 1–9). Reutiliza TODOS los patrones ya establecidos:
> `createCrudHooks` (front), `createZodDto` + Zod en `packages/shared`, extensión de Prisma
> (`AUDITED_MODELS`), guards por permiso (`@RequirePermissions` + `PERMISSIONS`), paginación,
> filtro de errores uniforme. **No inventar patrones nuevos: copiar los existentes.**

## Contexto / patrones a copiar (fuente en el repo)

- Enums de dominio: `packages/shared/src/common/enums.ts` (patrón `as const` + type).
- Schemas Zod + tipos: `packages/shared/src/business-entities/business-entities.schemas.ts`.
- Permisos: `packages/shared/src/auth/permissions.ts` (+ re-seed en `apps/backend/prisma/seed.ts`).
- Modelo Prisma con base audit/soft-delete: ver `Product`/`BusinessEntity` en `schema.prisma`.
- Registrar modelo auditado: `AUDITED_MODELS` en `apps/backend/src/prisma/prisma.extension.ts`.
- Módulo backend (service/controller/dto/module): copiar `products/` o `business-entities/`.
- Uso de `Prisma.Decimal` para dinero: `products.service.ts`.
- Transacción: `this.prisma.$transaction(async (tx) => { ... })`.
- ABM front: copiar `app/(dashboard)/productos/` (page + api + form) y nav en `lib/nav.ts`.

## Principios específicos de comprobantes

1. **Dinero SIEMPRE `Decimal`** (columnas `@db.Decimal`), nunca Float. Cálculos con `Prisma.Decimal`.
2. **Numeración transaccional**: el número se obtiene incrementando atómicamente una fila de
   `ComprobanteSequence` DENTRO de la misma transacción que crea el comprobante.
3. **Comprobantes no se borran**: se **anulan** (`estado = ANULADO`). No exponer DELETE.
4. **Todo o nada**: crear un comprobante (cabecera + ítems + número + —futuro— asiento/stock/CC)
   ocurre en UNA transacción. Dejar puntos de extensión comentados para Fases 12/14/15.
5. **Cálculo de totales en `packages/shared`** (una función pura) → front y back calculan igual.
6. **ARCA fuera de alcance**: numeración propia interna. El campo `cae`/`caeVto` queda nullable
   para cuando se enchufe la Fase 19 (ARCA), sin migración disruptiva.

---

# FASE 10 — Prerrequisitos (empresa, puntos de venta, numeración)

### 10.1 Shared
- Enums: `TipoComprobante` (FACTURA_A, REMITO_B, NOTA_CREDITO_A, NOTA_DEBITO_A, FACTURA_COMPRA),
  `ClaseComprobante` (VENTA, COMPRA), `EstadoComprobante` (EMITIDO, ANULADO).
- Metadata de cada tipo: `{ clase, letra, afectaCC: 'DEBE'|'HABER'|null, numeraInterno: boolean }`
  en un mapa `TIPO_COMPROBANTE_META` (para lógica compartida).
- Schemas: `companySchema` (upsert), `createPuntoVentaSchema` / `updatePuntoVentaSchema`.

### 10.2 Prisma (+ migración `empresa_pdv`)
- `Company` (singleton, id fijo `default`): razonSocial, cuit, condicionIva (enum existente),
  domicilio?, ingresosBrutos?, inicioActividades? — auditado, sin soft-delete real.
- `PuntoDeVenta`: numero (Int, unique), nombre, activo — auditado + soft-delete.
- `ComprobanteSequence`: `@@id([puntoDeVentaId, tipo])`, `ultimoNumero Int @default(0)`. NO auditado.
- Añadir `Company`, `PuntoDeVenta` a `AUDITED_MODELS`.

### 10.3 Backend
- `EmpresaModule`: `GET /empresa` y `PUT /empresa` (upsert del singleton). Permiso `empresa:read/update`.
- `PuntosVentaModule`: ABM (copiar de `products`). Permiso `puntos-venta:*`.
- Permisos nuevos en catálogo + `db:seed`.

### 10.4 Frontend
- Sección "Configuración": `/configuracion/empresa` (form) y `/configuracion/puntos-venta` (ABM).
- Ítems de nav gateados por permiso.

### Checklist Fase 10
- [ ] `GET/PUT /empresa` funciona (upsert singleton).
- [ ] ABM de puntos de venta (número único, 409 si repetido).
- [ ] Permisos sembrados; ADMIN los tiene.
- [ ] Build backend + front OK.

---

# FASE 11 — Comprobantes

### 11.1 Shared
- `createComprobanteSchema`:
  - `tipo` (TipoComprobante), `puntoDeVentaId`, `fecha` (coerce date),
  - `businessEntityId` (cliente/proveedor),
  - `numeroExterno?` (para FACTURA_COMPRA: número del proveedor),
  - `comprobanteAsociadoId?` (para NC/ND),
  - `observaciones?`,
  - `remitoViaje?` `{ transportista?, patente?, destino? }`,
  - `items: [{ productId?, descripcion, cantidad, precioUnitario, alicuotaIva }]` (min 1).
- Función pura `calcularTotales(items, { ivaIncluido })` → `{ subtotal, iva, total, items: [{...importes}] }`.
  - Venta A: precios netos, IVA se suma. B: según config (por defecto IVA incluido / no discriminado).
- `anularComprobanteSchema` `{ motivo? }`.
- Query schema (listado): pagination + `tipo?`, `clase?`, `businessEntityId?`, `desde?`, `hasta?`, `estado?`.

### 11.2 Prisma (+ migración `comprobantes`)
```
model Comprobante {
  id, tipo (TipoComprobante), clase (ClaseComprobante), estado (EstadoComprobante @default(EMITIDO))
  puntoDeVentaId?  numero Int?          // internos numerados; compra usa numeroExterno
  numeroExterno String?                 // nro del proveedor (FACTURA_COMPRA)
  fecha DateTime
  businessEntityId  (relación)
  comprobanteAsociadoId String?         // NC/ND -> factura origen (self relation)
  subtotal  Decimal @db.Decimal(14,2)
  iva       Decimal @db.Decimal(14,2)
  total     Decimal @db.Decimal(14,2)
  observaciones String?
  motivoAnulacion String?
  // Fiscal (ARCA, fase 19) — nullable desde ya:
  cae String?  caeVencimiento DateTime?
  items ComprobanteItem[]
  remitoViaje RemitoDeViaje?
  // base audit + soft-delete
  @@unique([puntoDeVentaId, tipo, numero])
}
model ComprobanteItem {
  id, comprobanteId, productId?, descripcion,
  cantidad Decimal @db.Decimal(14,3), precioUnitario Decimal @db.Decimal(14,4),
  alicuotaIva Decimal @db.Decimal(5,2),
  subtotal Decimal, ivaImporte Decimal, total Decimal
}
model RemitoDeViaje {
  id, comprobanteId @unique, numero Int?, transportista?, patente?, destino?, fecha
}
```
- Añadir `Comprobante` a `AUDITED_MODELS` (para audit/createdBy). No exponer delete.

### 11.3 Backend `ComprobantesModule`
- `create(dto)` en `prisma.$transaction`:
  1. valida entity (que sea cliente para VENTA / proveedor para COMPRA).
  2. calcula totales con la función de shared (server side, autoridad).
  3. si `numeraInterno`: número = `tx.comprobanteSequence.upsert(... increment 1)`.
  4. crea Comprobante + items (+ remitoViaje si aplica).
  5. **puntos de extensión comentados**: `// TODO Fase 12: impacto CC` / `// TODO Fase 14: stock`.
- `findAll(query)` paginado con filtros. `findOne(id)` con items + entity + remito.
- `anular(id, dto)` → estado ANULADO + motivo (no borra). Permiso `comprobantes:anular`.
- Permisos: `comprobantes:read/create/anular`.

### 11.4 Frontend
- `/comprobantes` (listado con filtros tipo/clase/fecha/estado + búsqueda).
- Form de alta (multi-línea de ítems, selección de producto que autocompleta precio/alícuota,
  cálculo de totales en vivo con la función de shared).
- Vista de detalle **imprimible** (CSS print → "Imprimir/Guardar como PDF"). *(PDF backend con
  pdfkit = mejora futura opcional.)*
- Acción "Anular" con confirmación.
- Nav gateado por `comprobantes:read`.

### Checklist Fase 11
- [ ] Crear Factura A: numera correlativo por (pdv, tipo), totales/IVA correctos (Decimal exacto).
- [ ] Crear dos facturas seguidas → números consecutivos sin huecos (test de numeración).
- [ ] Remito B genera su remito de viaje.
- [ ] NC/ND referencian un comprobante asociado.
- [ ] Factura de compra usa `numeroExterno` (no consume numeración interna).
- [ ] Anular deja estado ANULADO (no borra); sigue visible.
- [ ] Auditoría registra creación/anulación con el usuario.
- [ ] Permisos: sin `comprobantes:create` → 403.
- [ ] Vista imprimible renderiza el comprobante.

### Anti-pattern guards
- NO `Float` para dinero. NO borrar comprobantes (solo anular).
- NO calcular totales solo en el front (el back es la autoridad; front usa la MISMA función de shared).
- NO obtener el número fuera de la transacción (condición de carrera → números duplicados).
- NO implementar ARCA acá (campos `cae` quedan nullable, sin lógica).

---

# FASE 12 (siguiente, fuera de este plan)
Cuentas corrientes: al crear/anular comprobante, dentro de la MISMA transacción, registrar el
movimiento en la CC del tercero (DEBE/HABER según `TIPO_COMPROBANTE_META`). Los puntos de
extensión ya quedan marcados en `ComprobantesService`.
