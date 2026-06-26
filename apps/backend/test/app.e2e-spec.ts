import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { AppModule } from '../src/app.module';

const ADMIN = { email: 'admin@manicap.local', password: 'Admin1234!' };

describe('ERP Manicap (e2e)', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  const prisma = new PrismaClient();
  let adminToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    server = app.getHttpServer();

    const res = await request(server).post('/api/auth/login').send(ADMIN);
    adminToken = res.body.accessToken as string;
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  describe('Auth', () => {
    it('rechaza credenciales invalidas (401)', async () => {
      await request(server)
        .post('/api/auth/login')
        .send({ email: ADMIN.email, password: 'incorrecta' })
        .expect(401);
    });

    it('login devuelve access y refresh token', () => {
      expect(typeof adminToken).toBe('string');
      expect(adminToken.length).toBeGreaterThan(10);
    });

    it('/auth/me sin token devuelve 401', async () => {
      await request(server).get('/api/auth/me').expect(401);
    });

    it('/auth/me con token devuelve permisos efectivos', async () => {
      const res = await request(server)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(res.body.permissions).toContain('usuarios:read');
      expect(res.body).not.toHaveProperty('passwordHash');
    });

    it('refresh rota el token y el anterior queda revocado', async () => {
      const login = await request(server).post('/api/auth/login').send(ADMIN).expect(200);
      const oldRefresh = login.body.refreshToken as string;

      await request(server).post('/api/auth/refresh').send({ refreshToken: oldRefresh }).expect(200);
      // Reusar el viejo (ya rotado) debe fallar.
      await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: oldRefresh })
        .expect(401);
    });
  });

  describe('RBAC por permisos', () => {
    const suffix = Date.now();
    let userToken: string;

    beforeAll(async () => {
      const perms = await request(server)
        .get('/api/permissions')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      const clientesRead = (perms.body as { code: string; id: string }[]).find(
        (p) => p.code === 'clientes:read',
      )!.id;

      const role = await request(server)
        .post('/api/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: `SoloLecturaClientes_${suffix}`, permissionIds: [clientesRead] })
        .expect(201);

      const email = `e2e_${suffix}@manicap.local`;
      await request(server)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email, password: 'Test12345', fullName: 'E2E User', roleIds: [role.body.id] })
        .expect(201);

      const login = await request(server)
        .post('/api/auth/login')
        .send({ email, password: 'Test12345' })
        .expect(200);
      userToken = login.body.accessToken as string;
    });

    it('permite acceder a un recurso permitido (clientes:read -> 200)', async () => {
      await request(server)
        .get('/api/business-entities')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });

    it('bloquea un recurso sin permiso (usuarios:read -> 403)', async () => {
      await request(server)
        .get('/api/users')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('bloquea una accion sin permiso (clientes:create -> 403)', async () => {
      await request(server)
        .post('/api/business-entities')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          razonSocial: 'X',
          tipoDocumento: 'DNI',
          numeroDocumento: '12345678',
          condicionIva: 'CONSUMIDOR_FINAL',
          esCliente: true,
        })
        .expect(403);
    });
  });

  describe('Soft-delete + validacion', () => {
    it('valida CUIT invalido (400)', async () => {
      await request(server)
        .post('/api/business-entities')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          razonSocial: 'CUIT Malo',
          tipoDocumento: 'CUIT',
          numeroDocumento: '20123456780',
          condicionIva: 'RESPONSABLE_INSCRIPTO',
          esCliente: true,
        })
        .expect(400);
    });

    it('DELETE hace soft-delete: no aparece en listados pero la fila persiste', async () => {
      const dni = String(Date.now()).slice(-8);
      const created = await request(server)
        .post('/api/business-entities')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          razonSocial: `SoftDelete ${dni}`,
          tipoDocumento: 'DNI',
          numeroDocumento: dni,
          condicionIva: 'CONSUMIDOR_FINAL',
          esCliente: true,
        })
        .expect(201);
      const id = created.body.id as string;

      await request(server)
        .delete(`/api/business-entities/${id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);

      const list = await request(server)
        .get(`/api/business-entities?search=${dni}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(list.body.data.find((e: { id: string }) => e.id === id)).toBeUndefined();

      // La fila sigue existiendo fisicamente con deletedAt seteado.
      const raw = await prisma.businessEntity.findUnique({ where: { id } });
      expect(raw).not.toBeNull();
      expect(raw?.deletedAt).toBeInstanceOf(Date);
    });
  });
});
