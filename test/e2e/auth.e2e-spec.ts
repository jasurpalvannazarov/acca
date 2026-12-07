import { expect, test, type Page } from "@playwright/test";

const OWNER = { name: "Jasur Palvannazarov", email: "owner@example.com", password: "correct-horse-1" };

test.describe.configure({ mode: "serial" });

async function signIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/sign-in");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator("form button[type=submit]").click();
}

test("a signed-out visitor is sent to /sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole("heading", { name: "Kirish" })).toBeVisible();
});

test("the language switch changes every string and survives a reload", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Русский" }).click();
  await expect(page.getByRole("heading", { name: "Вход" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Вход" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
});

test("sign-up creates the first account and lands on the dashboard", async ({ page }) => {
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "ru", url: "http://localhost:3100" }]);
  await page.goto("/sign-up");
  await page.locator("#name").fill(OWNER.name);
  await page.locator("#email").fill(OWNER.email);
  await page.locator("#password").fill(OWNER.password);
  await page.locator("#confirmPassword").fill(OWNER.password);
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText(OWNER.email)).toBeVisible();
  const cookies = await page.context().cookies();
  expect(cookies.find((cookie) => cookie.name.includes("session_token"))?.httpOnly).toBe(true);
});

test("sign-up is closed once the account exists", async ({ page, request }) => {
  await page.goto("/sign-up");
  await expect(page).toHaveURL(/\/sign-in$/);
  const response = await request.post("/api/auth/sign-up/email", {
    data: { name: "Second", email: "second@example.com", password: "another-pass-1" },
  });
  expect(response.status()).toBe(403);
  expect((await response.json()).code).toBe("SIGN_UP_CLOSED");
});

test("sign-out ends the session and returns to /sign-in", async ({ page }) => {
  await signIn(page, OWNER.email, OWNER.password);
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByRole("button", { name: /Chiqish|Выйти|Sign out/ }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("wrong credentials show an inline error", async ({ page }) => {
  await signIn(page, OWNER.email, "wrong-password");
  await expect(page.locator("[data-slot=alert]")).toContainText(/notoʻgʻri|Неверный|Wrong/);
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("signing in restores the saved language, and the header switch saves a new one", async ({ page }) => {
  await signIn(page, OWNER.email, OWNER.password);
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.getByRole("button", { name: "Выйти" })).toBeVisible();

  // The switch in the app header saves the new choice.
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  // The shell works at 360 px: no sideways scroll, and the sidebar opens as a sheet.
  await page.setViewportSize({ width: 360, height: 780 });
  await page.reload();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Courses" })).toBeVisible();
  await expect(page.getByRole("dialog").getByText(OWNER.email)).toBeVisible();
});

test("repeated sign-in attempts from one IP are rate-limited", async ({ request }) => {
  const statuses: number[] = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await request.post("/api/auth/sign-in/email", {
      headers: { "x-forwarded-for": "203.0.113.7" },
      data: { email: OWNER.email, password: "wrong-password" },
    });
    statuses.push(response.status());
  }
  expect(statuses).toContain(429);
});
