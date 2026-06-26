/**
 * Seed idempotente:
 *  - Crea/actualiza el catalogo de permisos (ALL_PERMISSIONS).
 *  - Crea el rol ADMIN con TODOS los permisos.
 *  - Crea el usuario admin inicial (credenciales de ADMIN_EMAIL/ADMIN_PASSWORD).
 *
 * Ejecutar: npm run db:seed  (requiere Postgres arriba + migraciones aplicadas)
 * Re-ejecutable sin duplicar datos.
 */
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import { ALL_PERMISSIONS } from '@manicap/shared';

const prisma = new PrismaClient();

async function main() {
  // 1) Permisos (upsert por code).
  console.log(`Sembrando ${ALL_PERMISSIONS.length} permisos...`);
  for (const code of ALL_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code },
    });
  }
  const allPerms = await prisma.permission.findMany({ select: { id: true } });

  // 2) Rol ADMIN con todos los permisos.
  console.log('Creando/actualizando rol ADMIN...');
  const admin = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: { name: 'ADMIN', description: 'Acceso total al sistema' },
  });
  // Sincroniza permisos del rol (reemplaza el set).
  await prisma.rolePermission.deleteMany({ where: { roleId: admin.id } });
  await prisma.rolePermission.createMany({
    data: allPerms.map((p) => ({ roleId: admin.id, permissionId: p.id })),
    skipDuplicates: true,
  });

  // 3) Usuario admin inicial.
  const email = process.env.ADMIN_EMAIL ?? 'admin@manicap.local';
  const password = process.env.ADMIN_PASSWORD ?? 'Admin1234!';
  console.log(`Creando/actualizando usuario admin (${email})...`);
  const passwordHash = await argon2.hash(password);
  const user = await prisma.user.upsert({
    where: { email },
    update: { isActive: true },
    create: { email, fullName: 'Administrador', passwordHash, isActive: true },
  });
  // Asegura asignacion del rol ADMIN.
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: admin.id } },
    update: {},
    create: { userId: user.id, roleId: admin.id },
  });

  console.log('\nSeed completado.');
  console.log(`  Login: ${email} / ${password}`);
}

main()
  .catch((err) => {
    console.error('Seed FAIL:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
