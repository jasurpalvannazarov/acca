import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";
import { E2E_ENV } from "../../playwright.config";
import { OWNER, signInOwner } from "./helpers";

test.describe.configure({ mode: "serial" });

let page: Page;

/** Starts from a clean slate for the owner: earlier specs may have left courses or an exam date behind. */
async function resetOwnerData(): Promise<void> {
  const client = new Client({ connectionString: E2E_ENV.DATABASE_URL });
  await client.connect();
  try {
    await client.query('DELETE FROM courses WHERE user_id IN (SELECT id FROM "user" WHERE email = $1)', [OWNER.email]);
    await client.query(
      'UPDATE user_settings SET exam_date = NULL WHERE user_id IN (SELECT id FROM "user" WHERE email = $1)',
      [OWNER.email],
    );
  } finally {
    await client.end();
  }
}

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage({ extraHTTPHeaders: { origin: "http://localhost:3100" } });
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "en", url: "http://localhost:3100" }]);
  await signInOwner(page);
  await resetOwnerData();
});

test.afterAll(async () => {
  await page.close();
});

test("a new account sees a guide to its first course and a prompt for the exam date", async () => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 2, name: "Start with your first course" })).toBeVisible();
  await expect(page.getByText("Set your exam date to see how many days are left.")).toBeVisible();
  await page.getByRole("link", { name: "Go to courses" }).click();
  await expect(page).toHaveURL(/\/courses$/);
});

test("the exam date is picked in a calendar, counted down in days and can be cleared", async () => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Set exam date" }).click();
  await page.getByRole("button", { name: /next month/i }).click();
  await page.getByRole("gridcell").filter({ hasText: /^15$/ }).first().click();
  await expect(page.getByText("Exam date saved")).toBeVisible();
  await expect(page.getByText(/\d+ days left/)).toBeVisible();
  await page.getByRole("button", { name: "Clear date" }).click();
  await expect(page.getByText("Set your exam date to see how many days are left.")).toBeVisible();
});

test("course progress shows completed modules and continues with the first incomplete one", async () => {
  await page.goto("/courses");
  await page.getByRole("button", { name: "New course" }).first().click();
  await page.getByLabel("Title").fill("Dashboard course");
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard course" })).toBeVisible();
  const courseUrl = new URL(page.url()).pathname;
  for (const title of ["Basics", "Ledgers"]) {
    await page.goto(`${courseUrl}/modules/new`);
    await page.getByLabel("Title").fill(title);
    await page.getByRole("button", { name: "Create module" }).click();
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  }
  await page.goto(courseUrl);
  await page.getByRole("link", { name: "Basics", exact: true }).click();
  await page.getByRole("button", { name: "Mark as complete" }).click();
  await expect(page.getByRole("button", { name: "Mark as not complete" })).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByText("1 / 2 modules · 50%")).toBeVisible();
  await page.getByRole("link", { name: "Continue: Ledgers" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ledgers" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByText("No mock exams taken yet.")).toBeVisible();
  await expect(page.getByText("Practise a few questions to see which modules need more work.")).toBeVisible();
});
