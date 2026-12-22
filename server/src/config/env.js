import { z } from 'zod';
import dotenv from 'dotenv';

import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),
  CLIENT_ORIGIN: z.string().default(process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173'),
  SERVE_CLIENT: z.enum(['true', 'false']).default('false').transform(value => value === 'true'),
  BREVO_API_KEY: z.string().optional(),

  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),

  ACCESS_TOKEN_SECRET: z.string().min(16, 'ACCESS_TOKEN_SECRET must be at least 16 characters'),
  ACCESS_TOKEN_LIFETIME: z.string().default('15m'),
  REFRESH_TOKEN_SECRET: z.string().min(16, 'REFRESH_TOKEN_SECRET must be at least 16 characters'),
  REFRESH_TOKEN_LIFETIME: z.string().default('7d'),
  COOKIE_DOMAIN: z.string().default('localhost'),
  COOKIE_SECURE: z.preprocess(v => v === 'true', z.boolean()).default(false),
  CSRF_SECRET: z.string().min(16, 'CSRF_SECRET must be at least 16 characters'),

  EMAIL_TRANSPORT: z.enum(['console', 'smtp', 'brevo']).default('console'),
  EMAIL_FROM: z.string().default('noreply@que.local'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),

  REDIS_URL: z.string().optional(),

  ML_SERVICE_URL: z.string().default('http://localhost:8000'),
  ML_SERVICE_TOKEN: z.string().optional(),

  PLACES_PROVIDER: z.enum(['mock', 'google']).default('mock'),
  PLACES_API_KEY: z.string().optional(),

  STORAGE_PROVIDER: z.enum(['local', 's3']).default('local'),
  UPLOAD_DIR: z.string().default('./uploads'),

  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().default(100),

  FEATURE_GOOGLE_SIGNIN: z.preprocess(v => v === 'true', z.boolean()).default(false),
  FEATURE_SMS: z.preprocess(v => v === 'true', z.boolean()).default(false),
  FEATURE_CAPTCHA: z.preprocess(v => v === 'true', z.boolean()).default(false),
  FEATURE_AUTO_NOSHOW: z.preprocess(v => v === 'true', z.boolean()).default(false),
  FEATURE_MANUAL_REORDER: z.preprocess(v => v === 'true', z.boolean()).default(false),

  DEMO_MODE: z.preprocess(v => v === 'true', z.boolean()).default(false),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('debug'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  const errors = parsed.error.flatten().fieldErrors;
  for (const [field, messages] of Object.entries(errors)) {
    console.error(`  ${field}: ${messages.join(', ')}`);
  }
  console.error('\nPlease check your .env file against .env.example');
  process.exit(1);
}

const env = Object.freeze(parsed.data);

export default env;
