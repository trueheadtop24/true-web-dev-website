import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).optional(),
  PORT: z.coerce.number().int().positive().optional(),

  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(16),

  CLIENT_ORIGIN: z.string().min(1).optional(),

  MAILERSEND_API_KEY: z.string().min(1).optional(),
  MAILERSEND_FROM: z.string().email().optional(),
  MAILERSEND_LOGO_URL: z.string().min(1).optional(),

  ADMIN_EMAIL: z.string().email(),
  ADMIN_PASSWORD: z.string().min(8),
});

export type Env = z.infer<typeof EnvSchema>;

export function loadEnv(): Env {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment variables:\n${message}`);
  }
  return parsed.data;
}
