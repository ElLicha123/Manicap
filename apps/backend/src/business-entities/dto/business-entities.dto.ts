import { createZodDto } from 'nestjs-zod';
import {
  createBusinessEntitySchema,
  updateBusinessEntitySchema,
  businessEntityQuerySchema,
} from '@manicap/shared';

export class CreateBusinessEntityDto extends createZodDto(createBusinessEntitySchema) {}
export class UpdateBusinessEntityDto extends createZodDto(updateBusinessEntitySchema) {}
export class BusinessEntityQueryDto extends createZodDto(businessEntityQuerySchema) {}
