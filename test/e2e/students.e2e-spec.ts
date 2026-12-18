import { execSync } from "node:child_process";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { E2E_ENV } from "../../playwright.config";
import { signInOwner } from "./helpers";

// FEAT-14: the admin creates a student; the student studies the shared bank with their own results; the admin
// sees those results and resets a forgotten password.
test.describe.configure({ mode: "serial" });

const BASE = "http://localhost:3100";
// FEAT-14: the admin gives a login and a password; the student writes their own name at first sign-in.
const STUDENT = { name: "Aziza Karimova", login: "aziza937", password: "first-pass-1" };
const NEW_PASSWORD = "second-pass-2";

let admin: Page;
let student: Page;
/** The admin's own attempts at the topic test before the student sits it (other specs may have sat it). */
let adminAttempts = 0;
const TOPIC_TEST = "Test: Sales tax, discounts and returns (Chapter 4)";

async function attemptRows(page: Page): Promise<number> {
  await page.goto("/mock-exams");
  await page.getByRole("link", { name: TOPIC_TEST, exact: true }).click();
  await expect(page.getByRole("button", { name: /Start exam|Continue/ }).first()).toBeVisible();
  return page.locator("tbody tr").count();
}

async function englishPage(browser: Browser): Promise<Page> {
  const page = await browser.newPage({ extraHTTPHeaders: { origin: BASE } });
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "en", url: BASE }]);
  return page;
}

/** Signs in through the API, waiting out Better Auth's sign-in rate limit (3 per 10 s) when needed. */
async function signIn(page: Page, email: string, password: string): Promise<number> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await page.request.post("/api/auth/sign-in/email", { data: { email, password } });
    if (response.status() !== 429) return response.status();
    await page.waitForTimeout(11_000);
  }
  throw new Error("Sign-in stayed rate-limited");
}

test.beforeAll(async ({ browser }) => {
  admin = await englishPage(browser);
  await signInOwner(admin);
  // The shared bank (idempotent: a no-op when an earlier spec already seeded it).
  execSync("npm run -s seed", { env: { ...process.env, ...E2E_ENV }, stdio: "pipe" });
  student = await englishPage(browser);
  adminAttempts = await attemptRows(admin);
});

test.afterAll(async () => {
  await admin.close();
  await student.close();
});

test("the admin creates a student account and sees the login once", async () => {
  await admin.goto("/dashboard");
  await admin.getByRole("link", { name: "Students" }).click();
  await expect(admin.getByRole("heading", { level: 1, name: "Students" })).toBeVisible();
  await admin.getByRole("button", { name: "New student" }).click();
  // Only a login and a password: no name, no email.
  await expect(admin.getByRole("dialog").getByRole("textbox")).toHaveCount(2);
  await admin.getByRole("dialog").getByLabel("Login").fill("Bad login");
  await admin.getByRole("button", { name: "Create account" }).click();
  await expect(admin.getByText("Use 3–32 lower-case letters", { exact: false })).toBeVisible();
  await admin.getByRole("dialog").getByLabel("Login").fill(STUDENT.login);
  await admin.getByRole("dialog").getByRole("textbox", { name: "Password" }).fill("short");
  await admin.getByRole("button", { name: "Create account" }).click();
  await expect(admin.getByText("The password needs at least 8 characters.")).toBeVisible();
  await admin.getByRole("dialog").getByRole("textbox", { name: "Password" }).fill(STUDENT.password);
  await admin.getByRole("button", { name: "Create account" }).click();
  const dialog = admin.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Account created" })).toBeVisible();
  await expect(dialog.getByText(STUDENT.login, { exact: true })).toBeVisible();
  await expect(dialog.getByText(STUDENT.password)).toBeVisible();
  await dialog.getByRole("button", { name: "Done" }).click();
  // No name until the student gives it.
  await expect(admin.getByRole("row", { name: new RegExp(STUDENT.login) }).getByText("No name yet")).toBeVisible();

  // The same login twice is refused.
  await admin.getByRole("button", { name: "New student" }).click();
  await admin.getByRole("dialog").getByLabel("Login").fill(STUDENT.login);
  await admin.getByRole("dialog").getByRole("textbox", { name: "Password" }).fill("another-pass-3");
  await admin.getByRole("button", { name: "Create account" }).click();
  await expect(admin.getByRole("alert").filter({ hasText: "already taken" })).toBeVisible();
  await admin.keyboard.press("Escape");
});

test("the student signs in with the login and must give their name first", async () => {
  await student.goto("/sign-in");
  await student.locator("#email").fill(STUDENT.login);
  await student.locator("#password").fill(STUDENT.password);
  await student.locator("form button[type=submit]").click();
  // The student's own saved language (Uzbek by default) follows them.
  await expect(student).toHaveURL(/\/welcome$/);
  await expect(student.getByRole("heading", { name: "Ismingiz nima?" })).toBeVisible();
  await student.context().addCookies([{ name: "NEXT_LOCALE", value: "en", url: BASE }]);
  // Nothing else opens before the name is given.
  await student.goto("/mock-exams");
  await expect(student).toHaveURL(/\/welcome$/);
  await student.getByRole("button", { name: "Continue" }).click();
  await expect(student.getByText("Enter your name.")).toBeVisible();
  await student.getByLabel("Your name").fill(STUDENT.name);
  await student.getByRole("button", { name: "Continue" }).click();
  await expect(student).toHaveURL(/\/dashboard$/);
  await expect(student.getByText(STUDENT.name)).toBeVisible();
  await expect(student.getByText(STUDENT.login, { exact: true })).toBeVisible();
});

test("the student studies the shared bank but cannot change it", async () => {
  await student.goto("/courses");
  await expect(student.getByRole("link", { name: "FA — Financial Accounting" })).toBeVisible();
  await expect(student.getByRole("button", { name: "New course" })).toHaveCount(0);
  await expect(student.getByRole("link", { name: "Students" })).toHaveCount(0);

  await student.goto("/mock-exams");
  await expect(student.getByRole("link", { name: "FA mock 1", exact: true })).toBeVisible();
  await expect(student.getByRole("link", { name: "New mock exam" })).toHaveCount(0);
  await expect(student.getByRole("link", { name: /^Edit / })).toHaveCount(0);

  // FEAT-15: the admin's new FA mocks are invisible to a student.
  await expect(student.getByRole("link", { name: "FA new mock 1", exact: true })).toHaveCount(0);
  await expect(student.getByRole("link", { name: "FA mocks" })).toHaveCount(0);
  await student.goto("/fa-mocks");
  await expect(student).toHaveURL(/\/dashboard$/);

  // Admin pages and content forms send a student away.
  await student.goto("/admin/users");
  await expect(student).toHaveURL(/\/dashboard$/);
  await student.goto("/mock-exams/new");
  await expect(student).toHaveURL(/\/dashboard$/);

  // A topic test of the bank: their own attempt.
  await student.goto("/mock-exams");
  await student.getByRole("link", { name: TOPIC_TEST, exact: true }).click();
  await expect(student.getByText("No attempts yet", { exact: false })).toBeVisible();
  await student.getByRole("button", { name: "Start exam" }).click();
  await expect(student.getByText("Question 1 of 10")).toBeVisible();
  await student.getByRole("button", { name: "Submit exam" }).click();
  await student.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(student.getByText("0 / 20 marks · 0%")).toBeVisible();
});

test("the admin sees the student's result read-only, and not as their own", async () => {
  await admin.goto("/admin/users");
  await expect(admin.getByRole("row", { name: new RegExp(STUDENT.name) }).getByText("0% · Failed")).toBeVisible();
  await admin.getByRole("link", { name: STUDENT.name }).click();
  await expect(admin.getByRole("heading", { level: 1, name: STUDENT.name })).toBeVisible();
  const row = admin.getByRole("row", { name: /Sales tax, discounts and returns/ });
  await expect(row.getByText("0 / 20 · 0%")).toBeVisible();
  await row.getByRole("link", { name: "View" }).click();
  await expect(admin.getByText("0 / 20 marks · 0%")).toBeVisible();
  await expect(admin.getByRole("button", { name: "Start exam" })).toHaveCount(0);

  // The admin's own history of that test does not gain the student's attempt.
  expect(await attemptRows(admin)).toBe(adminAttempts);
});

test("a forgotten password: the admin sets a new one and the old one stops working", async () => {
  await admin.goto("/admin/users");
  await admin.getByRole("button", { name: `Set a new password for ${STUDENT.name}` }).click();
  await admin.getByRole("dialog").getByRole("textbox", { name: "Password" }).fill(NEW_PASSWORD);
  await admin.getByRole("button", { name: "Set password" }).click();
  await expect(admin.getByRole("dialog").getByText(NEW_PASSWORD)).toBeVisible();
  await admin.getByRole("button", { name: "Done" }).click();

  // The student's session ended; the old password is refused, the new one works.
  await student.goto("/dashboard");
  await expect(student).toHaveURL(/\/sign-in$/);
  const email = `${STUDENT.login}@students.invalid`;
  expect(await signIn(student, email, STUDENT.password)).toBe(401);
  expect(await signIn(student, email, NEW_PASSWORD)).toBe(200);
  await student.goto("/dashboard");
  await expect(student).toHaveURL(/\/dashboard$/);
});

test("the admin has a separate FA mocks menu with the new mocks; the shared list keeps FA mock 1–10 (FEAT-15)", async () => {
  await admin.goto("/dashboard");
  await admin.getByRole("link", { name: "FA mocks" }).click();
  await expect(admin.getByRole("heading", { level: 1, name: "FA mocks" })).toBeVisible();
  const first = admin.getByRole("link", { name: "FA new mock 1", exact: true });
  await expect(first).toBeVisible();
  await expect(admin.getByRole("link", { name: "FA mock 1", exact: true })).toHaveCount(0);
  await first.click();
  await expect(admin.getByText(/37 questions · 100 marks · 120 min · pass 50%/)).toBeVisible();
  await expect(admin.getByRole("button", { name: "Start exam" })).toBeVisible();
  const newMockUrl = admin.url();

  await admin.goto("/mock-exams");
  await expect(admin.getByRole("link", { name: "FA mock 1", exact: true })).toBeVisible();
  await expect(admin.getByRole("link", { name: "FA mock 10", exact: true })).toBeVisible();
  await expect(admin.getByRole("link", { name: "FA new mock 1", exact: true })).toHaveCount(0);

  // A student who guesses the address gets the not-found screen (the page streams, so the status is 200).
  expect(await signIn(student, `${STUDENT.login}@students.invalid`, NEW_PASSWORD)).toBe(200);
  await student.context().addCookies([{ name: "NEXT_LOCALE", value: "en", url: BASE }]);
  await student.goto(newMockUrl);
  await expect(student.getByRole("heading", { level: 1, name: "Not found" })).toBeVisible();
  await expect(student.getByRole("button", { name: "Start exam" })).toHaveCount(0);
});
