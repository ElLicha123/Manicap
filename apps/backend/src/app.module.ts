import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ClsModule } from 'nestjs-cls';
import type { Request } from 'express';
import { validateEnv } from './config/env.validation';
import { CLS_IP, CLS_USER_AGENT } from './common/request-context/cls.keys';
import { CommonModule } from './common/common.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { PermissionsGuard } from './auth/guards/permissions.guard';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { AuditModule } from './audit/audit.module';
import { BusinessEntitiesModule } from './business-entities/business-entities.module';
import { ProductsModule } from './products/products.module';
import { EmpresaModule } from './empresa/empresa.module';
import { PuntosVentaModule } from './puntos-venta/puntos-venta.module';
import { ComprobantesModule } from './comprobantes/comprobantes.module';
import { CuentasCorrientesModule } from './cuentas-corrientes/cuentas-corrientes.module';
import { RecibosModule } from './recibos/recibos.module';
import { ChequesModule } from './cheques/cheques.module';
import { StockModule } from './stock/stock.module';
import { ContabilidadModule } from './contabilidad/contabilidad.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    // Config global con validacion Zod del entorno (falla al arrancar si es invalida).
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),

    // Contexto de request (AsyncLocalStorage). El userId lo setea el guard de
    // auth (Fase 3); aca capturamos ip y user-agent para auditoria.
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        setup: (cls, req: Request) => {
          cls.set(CLS_IP, req.ip);
          cls.set(CLS_USER_AGENT, req.headers['user-agent']);
        },
      },
    }),

    CommonModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    AuditModule,
    BusinessEntitiesModule,
    ProductsModule,
    EmpresaModule,
    PuntosVentaModule,
    ComprobantesModule,
    CuentasCorrientesModule,
    RecibosModule,
    ChequesModule,
    StockModule,
    ContabilidadModule,
  ],
  controllers: [HealthController],
  providers: [
    // Orden importante: primero autentica (setea request.user), luego autoriza.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
