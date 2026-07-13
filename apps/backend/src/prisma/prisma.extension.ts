import { PrismaClient } from '@prisma/client';
import { ClsService } from 'nestjs-cls';
import { CLS_USER_ID, CLS_IP, CLS_USER_AGENT } from '../common/request-context/cls.keys';

/**
 * Modelos con campos base de auditoria + soft-delete (createdById/updatedById/deletedAt).
 * Al agregar una nueva entidad de negocio (clientes, productos, etc.), sumar su
 * nombre de modelo aca. Mantenerlo sincronizado con el schema.prisma.
 */
export const AUDITED_MODELS = new Set<string>([
  'User',
  'Role',
  'BusinessEntity',
  'Product',
  'Company',
  'PuntoDeVenta',
  'Comprobante',
  'Recibo',
  'Cheque',
  'CuentaContable',
  'AsientoContable',
]);

/** Campos que NUNCA deben quedar registrados en AuditLog. */
const SENSITIVE_FIELDS = new Set<string>(['passwordHash', 'tokenHash']);

/** Convierte "User" -> "user" para acceder a la propiedad del client. */
function modelProp(model: string): string {
  return model.charAt(0).toLowerCase() + model.slice(1);
}

/** Quita campos sensibles de un objeto antes de loguearlo. */
function sanitize(row: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!row) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (!SENSITIVE_FIELDS.has(k)) out[k] = v;
  }
  return out;
}

/** Diff de campos escalares cambiados entre before/after. */
function buildDiff(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null,
): Record<string, { from: unknown; to: unknown }> {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  for (const k of keys) {
    if (SENSITIVE_FIELDS.has(k)) continue;
    const b = before?.[k];
    const a = after?.[k];
    if (JSON.stringify(b) !== JSON.stringify(a)) {
      changes[k] = { from: b ?? null, to: a ?? null };
    }
  }
  return changes;
}

/** Normaliza a JSON plano (convierte Date -> ISO string). */
function toPlainJson(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value ?? null));
}

/**
 * Crea el PrismaClient extendido con:
 *  - Soft-delete: delete/deleteMany se transforman en update(deletedAt=now()).
 *  - Filtro de borrados: reads excluyen filas con deletedAt != null.
 *  - Auditoria de identidad: create/update completan createdById/updatedById desde CLS.
 *  - Auditoria de historial: create/update/delete escriben un AuditLog con el diff.
 *
 * Toda esta logica vive AQUI, centralizada. Los services no la replican.
 */
export function createExtendedPrismaClient(cls: ClsService) {
  const base = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

  const currentUserId = (): string | undefined => cls.get<string | undefined>(CLS_USER_ID);

  /** Inyecta `deletedAt: null` en el where de un modelo auditable. */
  const excludeDeleted = (model: string | undefined, args: { where?: Record<string, unknown> }) => {
    if (model && AUDITED_MODELS.has(model)) {
      args.where = { deletedAt: null, ...(args.where ?? {}) };
    }
    return args;
  };

  /** Escribe un AuditLog (best-effort: nunca rompe la operacion principal). */
  const writeAudit = async (
    action: 'CREATE' | 'UPDATE' | 'DELETE',
    entity: string,
    entityId: string,
    changes: unknown,
  ): Promise<void> => {
    try {
      await base.auditLog.create({
        data: {
          userId: currentUserId() ?? null,
          action,
          entity,
          entityId,
          changes: toPlainJson(changes) as object,
          ip: cls.get<string | undefined>(CLS_IP) ?? null,
          userAgent: cls.get<string | undefined>(CLS_USER_AGENT) ?? null,
        },
      });
    } catch {
      // No propagar: la auditoria no debe tumbar la operacion de negocio.
    }
  };

  return base.$extends({
    name: 'soft-delete-audit',
    query: {
      $allModels: {
        // ---- Reads: excluir soft-deleted ----
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async findMany({ model, args, query }: any) {
          return query(excludeDeleted(model, args));
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async findFirst({ model, args, query }: any) {
          return query(excludeDeleted(model, args));
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async findFirstOrThrow({ model, args, query }: any) {
          return query(excludeDeleted(model, args));
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async count({ model, args, query }: any) {
          return query(excludeDeleted(model, args ?? {}));
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async aggregate({ model, args, query }: any) {
          return query(excludeDeleted(model, args));
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async groupBy({ model, args, query }: any) {
          return query(excludeDeleted(model, args));
        },

        // ---- Writes: auditoria de identidad + historial ----
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async create({ model, args, query }: any) {
          if (!AUDITED_MODELS.has(model)) return query(args);
          const uid = currentUserId();
          if (args.data) args.data = { createdById: uid, updatedById: uid, ...args.data };
          const result = await query(args);
          // Snapshot de la fila completa (consistente, sin relaciones ni campos sensibles).
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const after = await (base as any)[modelProp(model)].findUnique({
            where: { id: result.id },
          });
          await writeAudit('CREATE', model, result.id, { after: sanitize(after) });
          return result;
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async createMany({ model, args, query }: any) {
          if (AUDITED_MODELS.has(model) && Array.isArray(args.data)) {
            const uid = currentUserId();
            args.data = args.data.map((d: Record<string, unknown>) => ({
              createdById: uid,
              updatedById: uid,
              ...d,
            }));
          }
          return query(args);
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async update({ model, args, query }: any) {
          if (!AUDITED_MODELS.has(model)) return query(args);
          const prop = modelProp(model);
          // before y after se leen con la MISMA forma (fila completa) para un diff limpio.
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const before = await (base as any)[prop].findUnique({ where: args.where });
          if (args.data) args.data = { updatedById: currentUserId(), ...args.data };
          const result = await query(args);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const after = await (base as any)[prop].findUnique({ where: args.where });
          await writeAudit('UPDATE', model, result.id, buildDiff(before, after));
          return result;
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async updateMany({ model, args, query }: any) {
          // Operacion masiva: solo inyecta identidad (sin auditoria por fila).
          if (AUDITED_MODELS.has(model) && args.data) {
            args.data = { updatedById: currentUserId(), ...args.data };
          }
          return query(args);
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async upsert({ model, args, query }: any) {
          if (AUDITED_MODELS.has(model)) {
            const uid = currentUserId();
            if (args.create) args.create = { createdById: uid, updatedById: uid, ...args.create };
            if (args.update) args.update = { updatedById: uid, ...args.update };
          }
          return query(args);
        },

        // ---- Deletes: soft-delete + auditoria DELETE ----
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async delete({ model, args, query }: any) {
          if (!AUDITED_MODELS.has(model)) return query(args);
          const prop = modelProp(model);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const before = await (base as any)[prop].findUnique({ where: args.where });
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const result = await (base as any)[prop].update({
            where: args.where,
            data: { deletedAt: new Date(), updatedById: currentUserId() },
          });
          if (before) await writeAudit('DELETE', model, before.id, { before: sanitize(before) });
          return result;
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        async deleteMany({ model, args, query }: any) {
          // Operacion masiva: soft-delete sin auditoria por fila.
          if (AUDITED_MODELS.has(model)) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            return (base as any)[modelProp(model)].updateMany({
              where: { deletedAt: null, ...(args.where ?? {}) },
              data: { deletedAt: new Date(), updatedById: currentUserId() },
            });
          }
          return query(args);
        },
      },
    },
  });
}

export type ExtendedPrismaClient = ReturnType<typeof createExtendedPrismaClient>;
