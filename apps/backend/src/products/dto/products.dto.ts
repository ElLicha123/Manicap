import { createZodDto } from 'nestjs-zod';
import { createProductSchema, updateProductSchema } from '@manicap/shared';

export class CreateProductDto extends createZodDto(createProductSchema) {}
export class UpdateProductDto extends createZodDto(updateProductSchema) {}
