import { vi } from "vitest";

// Self-contained defaults: no developer .env is needed, and nothing here talks to a real service.
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL ??= "redis://localhost:6379";
process.env.BETTER_AUTH_SECRET ??= "test-secret-test-secret-test-secret-1234";
process.env.BETTER_AUTH_URL ??= "http://localhost:3000";

// "server-only" throws outside the React server build; in unit tests it is a no-op.
vi.mock("server-only", () => ({}));
