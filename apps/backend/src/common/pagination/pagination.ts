import { createZodDto } from 'nestjs-zod';
import { paginationQuerySchema, type Paginated } from '@manicap/shared';

/** DTO de query de paginacion (valida ?page=&pageSize=&search=). */
export class PaginationQueryDto extends createZodDto(paginationQuerySchema) {}

export type { Paginated };

/** Construye la respuesta paginada estandar { data, meta }. */
export function paginate<T>(
  data: T[],
  total: number,
  page: number,
  pageSize: number,
): Paginated<T> {
  return {
    data,
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

/** Calcula skip/take para Prisma desde page/pageSize. */
export function toPrismaPagination(page: number, pageSize: number): { skip: number; take: number } {
  return { skip: (page - 1) * pageSize, take: pageSize };
}
