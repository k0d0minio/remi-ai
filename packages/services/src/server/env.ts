import { z } from "zod";

/**
 * Every server-side environment read in the monorepo goes through here.
 *
 * Two reasons it is worth the indirection: a missing variable fails at boot with
 * the variable's name rather than as `undefined` three layers down, and
 * `.icm/docs/ENV.md` has exactly one file to stay in sync with. Adding a
 * `process.env.*` read anywhere else is a review blocker.
 */
const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  APP_URL: z.string().url().optional(),
  DATABASE_URL: z.string().optional(),
  AUTH_SECRET: z.string().optional(),
  NEON_AUTH_BASE_URL: z.string().url().optional(),
  /** The SDK refuses a shorter secret: fail at boot, naming the variable. */
  NEON_AUTH_COOKIE_SECRET: z.string().min(32).optional(),
  OPERATOR_EMAIL: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  /** Vercel Cron sends it as `Authorization: Bearer <value>`. Unset: 503. */
  CRON_SECRET: z.string().optional(),
  /** The Vercel AI Gateway key. Unset: no AI adapter registers. */
  AI_GATEWAY_API_KEY: z.string().optional(),
  /**
   * `production`, `uat` or `preview`, set by Vercel. The rule of the dish
   * skeletons reads it: only production refuses a skeleton that is not
   * verified (REM-193).
   */
  VERCEL_TARGET_ENV: z.string().optional(),
});

export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | null = null;

export const env = (): ServerEnv => {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`invalid server environment — check: ${names}`);
    }
    cached = parsed.data;
  }
  return cached;
};

/**
 * Read a variable that is optional in the schema but required by the code path
 * asking for it — so the failure names the caller as well as the variable.
 */
export const requireEnv = <K extends keyof ServerEnv>(
  key: K,
  usedBy: string,
): NonNullable<ServerEnv[K]> => {
  const value = env()[key];
  if (value === undefined || value === "") {
    throw new Error(
      `${String(key)} is not set — required by ${usedBy}. Add it in Vercel and document it in .icm/docs/ENV.md.`,
    );
  }
  return value as NonNullable<ServerEnv[K]>;
};
