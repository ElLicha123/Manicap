import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ClsService } from 'nestjs-cls';
import { InjectPrisma } from '../../prisma/prisma.module';
import { ExtendedPrismaClient } from '../../prisma/prisma.extension';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { CLS_USER_ID } from '../../common/request-context/cls.keys';
import type { Env } from '../../config/env.validation';

export interface JwtPayload {
  sub: string;
  email: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService<Env, true>,
    @InjectPrisma() private readonly prisma: ExtendedPrismaClient,
    private readonly cls: ClsService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get('JWT_ACCESS_SECRET', { infer: true }),
    });
  }

  /** Se ejecuta tras verificar la firma del token. Carga permisos efectivos. */
  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, isActive: true },
      include: {
        roles: {
          include: {
            role: { include: { permissions: { include: { permission: true } } } },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado o inactivo');
    }

    // Aplana permisos efectivos (roles -> permisos) y deduplica.
    const permissions = new Set<string>();
    for (const ur of user.roles) {
      for (const rp of ur.role.permissions) {
        permissions.add(rp.permission.code);
      }
    }

    // Setea el usuario en el contexto de request -> la extension de Prisma
    // lo usa para completar createdById/updatedById (auditoria).
    this.cls.set(CLS_USER_ID, user.id);

    return { id: user.id, email: user.email, permissions: [...permissions] };
  }
}
