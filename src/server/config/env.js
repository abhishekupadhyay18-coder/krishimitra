import 'dotenv/config';
import { z } from 'zod';

const optional = z.string().optional();

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
    APP_URL: z.string().url('APP_URL must be a valid URL'),
    GEMINI_API_KEY: optional,
    GEMINI_MODEL: optional,
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    WEATHER_API_KEY: optional,
    // SMS (OTP for account recovery and family sign-in). Empty = not configured = those features say so honestly.
    SMS_PROVIDER: z.enum(['', 'console', 'twilio']).optional(),
    TWILIO_ACCOUNT_SID: optional,
    TWILIO_AUTH_TOKEN: optional,
    TWILIO_FROM: optional,
    // Multiplies the rate limits. Only for automated tests; production must keep it at 1.
    RATE_LIMIT_MULTIPLIER: z.coerce.number().int().min(1).max(100).default(1),
  })
  .superRefine((v, ctx) => {
    const problem = (path, message) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
    if (v.SMS_PROVIDER === 'twilio') {
      for (const key of ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_FROM']) {
        if (!v[key]?.trim()) problem(key, 'is required when SMS_PROVIDER=twilio');
      }
    }
    if (v.NODE_ENV === 'production') {
      if (v.SMS_PROVIDER === 'console') problem('SMS_PROVIDER', 'the "console" provider prints codes to the log and is for development only');
      if (v.RATE_LIMIT_MULTIPLIER !== 1) problem('RATE_LIMIT_MULTIPLIER', 'must be 1 in production');
      if (v.JWT_SECRET.length < 32) problem('JWT_SECRET', 'must be at least 32 characters in production');
    }
  });

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
  console.error(`\nInvalid environment configuration. Fix your .env file:\n${lines.join('\n')}\n`);
  throw new Error('Invalid environment configuration');
}

// Blank values in .env (KEY=) are treated as "not set".
const clean = (v) => (v && v.trim() ? v.trim() : undefined);

export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

export const env = {
  ...parsed.data,
  GEMINI_API_KEY: clean(parsed.data.GEMINI_API_KEY),
  GEMINI_MODEL: clean(parsed.data.GEMINI_MODEL) ?? DEFAULT_GEMINI_MODEL,
  GOOGLE_CLIENT_ID: clean(parsed.data.GOOGLE_CLIENT_ID),
  GOOGLE_CLIENT_SECRET: clean(parsed.data.GOOGLE_CLIENT_SECRET),
  WEATHER_API_KEY: clean(parsed.data.WEATHER_API_KEY),
  SMS_PROVIDER: clean(parsed.data.SMS_PROVIDER),
  TWILIO_ACCOUNT_SID: clean(parsed.data.TWILIO_ACCOUNT_SID),
  TWILIO_AUTH_TOKEN: clean(parsed.data.TWILIO_AUTH_TOKEN),
  TWILIO_FROM: clean(parsed.data.TWILIO_FROM),
};
