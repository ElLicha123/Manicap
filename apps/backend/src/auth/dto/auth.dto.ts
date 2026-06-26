import { createZodDto } from 'nestjs-zod';
import { loginSchema, refreshSchema } from '@manicap/shared';

export class LoginDto extends createZodDto(loginSchema) {}
export class RefreshDto extends createZodDto(refreshSchema) {}
