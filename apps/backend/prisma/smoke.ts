/**
 * Smoke test de la infraestructura base (Fase 2).
 * Verifica, contra la DB real, que la extension de Prisma:
 *  1. Completa createdById/updatedById desde el contexto (CLS simulado).
 *  2. delete() hace soft-delete (setea deletedAt, NO borra la fila).
 *  3. findMany/findFirst excluyen filas soft-deleted.
 *  4. La fila sigue existiendo fisicamente (verificado con un client crudo).
 *
 * Ejecutar: npm run smoke:prisma  (requiere Postgres arriba + migracion aplicada)
 */
import { PrismaClient } from '@prisma/client';
import type { ClsService } from 'nestjs-cls';
import { createExtendedPrismaClient } from '../src/prisma/prisma.extension';
import { CLS_USER_ID } from '../src/common/request-context/cls.keys';

// CLS simulado: devuelve un userId fijo para validar la auditoria.
const FAKE_USER_ID = 'smoke-user-id';
const clsStub = {
  get: (key: string) => (key === CLS_USER_ID ? FAKE_USER_ID : undefined),
} as unknown as ClsService;

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`ASSERT FAILED: ${msg}`);
  console.log(`  ok: ${msg}`);
}

async function main() {
  const prisma = createExtendedPrismaClient(clsStub);
  const raw = new PrismaClient(); // sin extension: ve TODO, incluso soft-deleted

  const email = `smoke_${Date.now()}@manicap.local`;

  try {
    console.log('1) create -> auditoria automatica');
    const created = await prisma.user.create({
      data: { email, fullName: 'Smoke Test', passwordHash: 'x' },
    });
    assert(created.createdById === FAKE_USER_ID, 'createdById se completo desde CLS');
    assert(created.updatedById === FAKE_USER_ID, 'updatedById se completo desde CLS');
    assert(created.deletedAt === null, 'deletedAt arranca en null');

    console.log('2) findMany -> incluye el activo');
    const before = await prisma.user.findMany({ where: { email } });
    assert(before.length === 1, 'el usuario activo aparece en findMany');

    console.log('3) delete -> soft delete');
    await prisma.user.delete({ where: { id: created.id } });

    console.log('4) findMany/findFirst -> excluyen soft-deleted');
    const afterMany = await prisma.user.findMany({ where: { email } });
    assert(afterMany.length === 0, 'findMany NO devuelve el soft-deleted');
    const afterFirst = await prisma.user.findFirst({ where: { id: created.id } });
    assert(afterFirst === null, 'findFirst NO devuelve el soft-deleted');

    console.log('5) la fila sigue existiendo fisicamente (client crudo)');
    const rawRow = await raw.user.findUnique({ where: { id: created.id } });
    assert(rawRow !== null, 'la fila existe fisicamente');
    assert(rawRow?.deletedAt instanceof Date, 'deletedAt quedo seteado');
    assert(rawRow?.updatedById === FAKE_USER_ID, 'updatedById se seteo en el soft-delete');

    // limpieza
    await raw.user.delete({ where: { id: created.id } });
    console.log('\nSMOKE TEST: PASS ✅');
  } finally {
    await prisma.$disconnect();
    await raw.$disconnect();
  }
}

main().catch((err) => {
  console.error('\nSMOKE TEST: FAIL ❌');
  console.error(err);
  process.exit(1);
});
