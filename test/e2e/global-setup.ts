import { execSync } from "node:child_process";
import Redis from "ioredis";
import { Client } from "pg";
import { E2E_ENV } from "../../playwright.config";

const TEST_DATABASE = "acca_test";

/** Empties the e2e database. Refuses to touch anything but the local acca_test database. */
async function emptyTestDatabase(url: string): Promise<void> {
  const parsed = new URL(url);
  if (parsed.pathname !== `/${TEST_DATABASE}` || parsed.hostname !== "localhost") {
    throw new Error(`E2E setup only empties the local ${TEST_DATABASE} database, not ${parsed.host}${parsed.pathname}`);
  }
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('TRUNCATE TABLE "user" CASCADE');
  } finally {
    await client.end();
  }
}

// Fresh state for every run: migrated, empty test database and no leftover auth keys in Redis.
export default async function globalSetup(): Promise<void> {
  execSync("npx prisma migrate deploy", { env: { ...process.env, ...E2E_ENV }, stdio: "inherit" });
  await emptyTestDatabase(E2E_ENV.DATABASE_URL);
  const redis = new Redis(E2E_ENV.REDIS_URL);
  const keys = await redis.keys("acca:auth:*");
  if (keys.length > 0) await redis.del(...keys);
  await redis.quit();
}
