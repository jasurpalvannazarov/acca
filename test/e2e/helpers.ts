import type { Page } from "@playwright/test";

export const OWNER = { name: "Jasur Palvannazarov", email: "owner@example.com", password: "correct-horse-1" };

/**
 * Signs the owner in through the API (creating the account if sign-up is still open), so the page shares the
 * session cookie. Waits out Better Auth's sign-in rate limit (3 per 10 s) if earlier specs used it up.
 */
export async function signInOwner(page: Page): Promise<void> {
  await page.request.post("/api/auth/sign-up/email", { data: OWNER });
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await page.request.post("/api/auth/sign-in/email", {
      data: { email: OWNER.email, password: OWNER.password },
    });
    if (response.ok()) return;
    if (response.status() !== 429) throw new Error(`Sign-in failed with ${response.status()}`);
    await page.waitForTimeout(11_000);
  }
  throw new Error("Sign-in stayed rate-limited");
}

/**
 * Inserts an FR-style Section C case (one number part, one written part with a marking guide) into a module of
 * the local e2e database. The app has no form for written questions — they come from the FR data files.
 */
export async function insertWrittenCase(moduleId: string): Promise<void> {
  const { Client } = await import("pg");
  const { E2E_ENV } = await import("../../playwright.config");
  const client = new Client({ connectionString: E2E_ENV.DATABASE_URL });
  await client.connect();
  try {
    const guide = JSON.stringify([
      { point: "Goodwill measured at fair value of consideration less net assets", marks: 4 },
      { point: "NCI at fair value", marks: 4 },
    ]);
    await client.query(
      `INSERT INTO question_cases (id, module_id, title, scenario, position, updated_at)
       VALUES ('e2e-case', $1, 'Pine Co group', 'Pine Co bought **80%** of Oak Co.', 1, now())`,
      [moduleId],
    );
    await client.query(
      `INSERT INTO questions (id, module_id, case_id, type, prompt, marks, number_answer, position, updated_at)
       VALUES ('e2e-part-1', $1, 'e2e-case', 'NUMBER', 'Group revenue ($000)?', 2, 1500, 100, now())`,
      [moduleId],
    );
    await client.query(
      `INSERT INTO questions (id, module_id, case_id, type, prompt, marks, model_answer, marking_guide, position, updated_at)
       VALUES ('e2e-part-2', $1, 'e2e-case', 'WRITTEN', 'Explain how goodwill is measured.', 8,
               'Goodwill = consideration + NCI - net assets.', $2::jsonb, 101, now())`,
      [moduleId, guide],
    );
  } finally {
    await client.end();
  }
}
