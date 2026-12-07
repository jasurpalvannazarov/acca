import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_URL: z.url(),
});

export type Env = z.infer<typeof envSchema>;

type Source = Record<string, string | undefined>;

/** On Vercel the auth base URL defaults to the deployment's own domain when BETTER_AUTH_URL is not set. */
function resolveAuthUrl(source: Source): string | undefined {
  if (source.BETTER_AUTH_URL) return source.BETTER_AUTH_URL;
  const host =
    source.VERCEL_ENV === "production"
      ? source.VERCEL_PROJECT_PRODUCTION_URL
      : (source.VERCEL_BRANCH_URL ?? source.VERCEL_URL);
  return host ? `https://${host}` : undefined;
}

export function parseEnv(source: Source): Env {
  const result = envSchema.safeParse({
    ...source,
    BETTER_AUTH_URL: resolveAuthUrl(source),
  });
  if (!result.success) {
    const fields = result.error.issues
      .map((issue) => issue.path.join("."))
      .join(", ");
    throw new Error(`Invalid environment variables: ${fields}`);
  }
  return result.data;
}

export const env: Env = parseEnv(process.env);
