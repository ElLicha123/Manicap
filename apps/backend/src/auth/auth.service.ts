import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import type { AuthTokens, AuthenticatedUser } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import type { Env } from '../config/env.validation';
import type { JwtPayload } from './strategies/jwt.strategy';

/** Convierte '15m' | '7d' | '30s' | '2h' a milisegundos. */
function durationToMs(ttl: string): number {
  const match = /^(\d+)([smhd])$/.exec(ttl.trim());
  if (!match) throw new Error(`TTL invalido: ${ttl}`);
  const value = Number(match[1]);
  const unit = match[2];
  const factor = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[unit]!;
  return value * factor;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectPrisma() private readonly prisma: ExtendedPrismaClient,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async login(email: string, password: string): Promise<AuthTokens> {
    const user = await this.prisma.user.findFirst({ where: { email, isActive: true } });
    // Verificamos siempre (aunque no exista) para no filtrar si el email existe.
    const valid = user
      ? await argon2.verify(user.passwordHash, password)
      : await argon2
          .verify('$argon2id$v=19$m=65536,t=3,p=4$invalid$invalid', password)
          .catch(() => false);

    if (!user || !valid) {
      throw new UnauthorizedException('Credenciales invalidas');
    }
    return this.issueTokens(user.id, user.email);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const { id, secret } = this.splitRefreshToken(refreshToken);
    const record = await this.prisma.refreshToken.findUnique({ where: { id } });

    if (
      !record ||
      record.revokedAt ||
      record.expiresAt.getTime() < Date.now() ||
      !(await argon2.verify(record.tokenHash, secret))
    ) {
      throw new UnauthorizedException('Refresh token invalido');
    }

    const user = await this.prisma.user.findFirst({
      where: { id: record.userId, isActive: true },
    });
    if (!user) throw new UnauthorizedException('Usuario no encontrado o inactivo');

    // Rotacion: revoca el actual y emite un par nuevo.
    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });
    return this.issueTokens(user.id, user.email);
  }

  async logout(refreshToken: string): Promise<void> {
    const { id } = this.splitRefreshToken(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async me(userId: string): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findFirstOrThrow({
      where: { id: userId },
      include: {
        roles: {
          include: {
            role: { include: { permissions: { include: { permission: true } } } },
          },
        },
      },
    });

    const roles = user.roles.map((ur) => ur.role.name);
    const permissions = new Set<string>();
    for (const ur of user.roles) {
      for (const rp of ur.role.permissions) permissions.add(rp.permission.code);
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roles,
      permissions: [...permissions],
    };
  }

  // ---- internos ----

  private async issueTokens(userId: string, email: string): Promise<AuthTokens> {
    const payload: JwtPayload = { sub: userId, email };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }),
      expiresIn: this.config.get('JWT_ACCESS_TTL', { infer: true }),
    });

    const secret = randomBytes(32).toString('hex');
    const tokenHash = await argon2.hash(secret);
    const ttlMs = durationToMs(this.config.get('JWT_REFRESH_TTL', { infer: true }));
    const record = await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt: new Date(Date.now() + ttlMs),
      },
    });

    return { accessToken, refreshToken: `${record.id}.${secret}` };
  }

  private splitRefreshToken(token: string): { id: string; secret: string } {
    const idx = token.indexOf('.');
    if (idx < 0) throw new UnauthorizedException('Refresh token invalido');
    return { id: token.slice(0, idx), secret: token.slice(idx + 1) };
  }
}
