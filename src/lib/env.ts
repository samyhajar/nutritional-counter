import * as z from "zod";

/**
 * Server-side environment access. Parsed lazily so that build steps and
 * scripts that do not touch the database can still import modules.
 */
const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  /** Legacy: used only by the seed scripts to pick the account to seed. */
  OWNER_USER_ID: z.string().min(1).optional(),
  /** When set, new accounts can be created on /register with this code. Unset = registration closed. */
  REGISTRATION_INVITE_CODE: z.string().min(8).optional(),
  USDA_API_KEY: z.string().optional(),
  OFF_CONTACT: z.string().optional(),
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().optional(),
  /** Bearer secret the reminder cron sends to /api/cron/reminders. */
  CRON_SECRET: z.string().min(16).optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment: ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

export function requireEnv(name: keyof ServerEnv): string {
  const value = getServerEnv()[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return String(value);
}
