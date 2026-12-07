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
