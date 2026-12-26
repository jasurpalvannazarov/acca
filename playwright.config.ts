import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

// E2E runs against the Docker Postgres/Redis, on a separate database (acca_test) that global setup resets.
export const E2E_ENV = {
  DATABASE_URL: "postgresql://acca:acca@localhost:5432/acca_test?schema=public",
  REDIS_URL: "redis://localhost:6379",
  BETTER_AUTH_SECRET: "e2e-secret-e2e-secret-e2e-secret-123456",
  BETTER_AUTH_URL: BASE_URL,
  // The students section is off in production (developer, 2026-12-26); the e2e suite keeps FEAT-14 covered.
  STUDENTS_SECTION: "on",
};

export default defineConfig({
  testDir: "test/e2e",
  testMatch: "**/*.e2e-spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  globalSetup: "./test/e2e/global-setup.ts",
  use: {
    baseURL: BASE_URL,
    trace: "off",
    extraHTTPHeaders: { origin: BASE_URL },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next dev --port ${PORT}`,
    url: `${BASE_URL}/sign-in`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: E2E_ENV,
  },
});
