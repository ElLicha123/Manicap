import { z } from 'zod';

/**
 * Esquema de variables de entorno. Si falta una requerida o tiene formato
 * invalido, la app NO arranca (falla en bootstrap con un mensaje claro).
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL es requerida'),

  FRONTEND_URL: z.string().url().default('http://localhost:3000'),

  // Auth / JWT (se usan en Fase 3, pero se exigen desde ya).
  JWT_ACCESS_SECRET: z.string().min(8, 'JWT_ACCESS_SECRET debe tener al menos 8 caracteres'),
  JWT_REFRESH_SECRET: z.string().min(8, 'JWT_REFRESH_SECRET debe tener al menos 8 caracteres'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),

  // Seed admin inicial (Fase 3).
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

/** Funcion `validate` para ConfigModule.forRoot. */
export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Variables de entorno invalidas:\n${issues}`);
  }
  return result.data;
}
