import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import type { CreateUserInput, UpdateUserInput, Paginated } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

/** Proyeccion publica: NUNCA incluye passwordHash. */
const userPublicSelect = {
  id: true,
  email: true,
  fullName: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  roles: { select: { role: { select: { id: true, name: true } } } },
} satisfies Prisma.UserSelect;

type PublicUser = Prisma.UserGetPayload<{ select: typeof userPublicSelect }>;

@Injectable()
export class UsersService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async create(dto: CreateUserInput): Promise<PublicUser> {
    const passwordHash = await argon2.hash(dto.password);
    try {
      return await this.prisma.user.create({
        data: {
          email: dto.email,
          fullName: dto.fullName,
          isActive: dto.isActive,
          passwordHash,
          roles: { create: dto.roleIds.map((roleId) => ({ roleId })) },
        },
        select: userPublicSelect,
      });
    } catch (e) {
      throw this.translateError(e);
    }
  }

  async findAll(page: number, pageSize: number, search?: string): Promise<Paginated<PublicUser>> {
    const where: Prisma.UserWhereInput = search
      ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' } },
            { fullName: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const { skip, take } = toPrismaPagination(page, pageSize);
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: userPublicSelect,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.user.count({ where }),
    ]);
    return paginate(data, total, page, pageSize);
  }

  async findOne(id: string): Promise<PublicUser> {
    const user = await this.prisma.user.findFirst({ where: { id }, select: userPublicSelect });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async update(id: string, dto: UpdateUserInput): Promise<PublicUser> {
    await this.findOne(id); // 404 si no existe

    const data: Prisma.UserUpdateInput = {};
    if (dto.email !== undefined) data.email = dto.email;
    if (dto.fullName !== undefined) data.fullName = dto.fullName;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.password !== undefined) data.passwordHash = await argon2.hash(dto.password);
    // Reemplaza el set de roles si viene roleIds.
    if (dto.roleIds !== undefined) {
      data.roles = { deleteMany: {}, create: dto.roleIds.map((roleId) => ({ roleId })) };
    }

    try {
      return await this.prisma.user.update({ where: { id }, data, select: userPublicSelect });
    } catch (e) {
      throw this.translateError(e);
    }
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id); // 404 si no existe
    // Soft-delete (extension) + desactivacion.
    await this.prisma.user.update({ where: { id }, data: { isActive: false } });
    await this.prisma.user.delete({ where: { id } });
  }

  private translateError(e: unknown): Error {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return new ConflictException('Ya existe un usuario con ese email');
    }
    return e as Error;
  }
}
