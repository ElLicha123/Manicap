import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { CreateRoleInput, UpdateRoleInput, Paginated } from '@manicap/shared';
import { InjectPrisma } from '../prisma/prisma.module';
import { ExtendedPrismaClient } from '../prisma/prisma.extension';
import { paginate, toPrismaPagination } from '../common/pagination/pagination';

const rolePublicSelect = {
  id: true,
  name: true,
  description: true,
  createdAt: true,
  updatedAt: true,
  permissions: {
    select: { permission: { select: { id: true, code: true, description: true } } },
  },
} satisfies Prisma.RoleSelect;

type PublicRole = Prisma.RoleGetPayload<{ select: typeof rolePublicSelect }>;

@Injectable()
export class RolesService {
  constructor(@InjectPrisma() private readonly prisma: ExtendedPrismaClient) {}

  async create(dto: CreateRoleInput): Promise<PublicRole> {
    try {
      return await this.prisma.role.create({
        data: {
          name: dto.name,
          description: dto.description,
          permissions: { create: dto.permissionIds.map((permissionId) => ({ permissionId })) },
        },
        select: rolePublicSelect,
      });
    } catch (e) {
      throw this.translateError(e);
    }
  }

  async findAll(page: number, pageSize: number, search?: string): Promise<Paginated<PublicRole>> {
    const where: Prisma.RoleWhereInput = search
      ? { name: { contains: search, mode: 'insensitive' } }
      : {};

    const { skip, take } = toPrismaPagination(page, pageSize);
    const [data, total] = await Promise.all([
      this.prisma.role.findMany({
        where,
        select: rolePublicSelect,
        orderBy: { name: 'asc' },
        skip,
        take,
      }),
      this.prisma.role.count({ where }),
    ]);
    return paginate(data, total, page, pageSize);
  }

  async findOne(id: string): Promise<PublicRole> {
    const role = await this.prisma.role.findFirst({ where: { id }, select: rolePublicSelect });
    if (!role) throw new NotFoundException('Rol no encontrado');
    return role;
  }

  async update(id: string, dto: UpdateRoleInput): Promise<PublicRole> {
    await this.findOne(id);

    const data: Prisma.RoleUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.permissionIds !== undefined) {
      data.permissions = {
        deleteMany: {},
        create: dto.permissionIds.map((permissionId) => ({ permissionId })),
      };
    }

    try {
      return await this.prisma.role.update({ where: { id }, data, select: rolePublicSelect });
    } catch (e) {
      throw this.translateError(e);
    }
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.role.delete({ where: { id } });
  }

  private translateError(e: unknown): Error {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return new ConflictException('Ya existe un rol con ese nombre');
    }
    return e as Error;
  }
}
