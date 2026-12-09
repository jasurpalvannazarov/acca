import { expect, test, type Page } from "@playwright/test";
import { signInOwner } from "./helpers";

test.describe.configure({ mode: "serial" });

const NOTES = [
  "# Depreciation",
  "",
  "Straight-line: **(cost - residual) / life**.",
  "",
  "| Year | Charge |",
  "| --- | ---: |",
  "| 1 | 6,000 |",
  "",
  "<b>raw html</b>",
].join("\n");

let page: Page;

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage({ extraHTTPHeaders: { origin: "http://localhost:3100" } });
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "en", url: "http://localhost:3100" }]);
  await signInOwner(page);
});

test.afterAll(async () => {
  await page.close();
});

async function addModule(courseUrl: string, title: string, notes = ""): Promise<void> {
  await page.goto(`${courseUrl}/modules/new`);
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Notes").fill(notes);
  await page.getByRole("button", { name: "Create module" }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

function moduleTitles(): Promise<string[]> {
  return page.locator("ol li a[href*='/modules/']:not([href$='/edit'])").allTextContents();
}

let courseUrl = "";

test("the empty list offers to create the first course", async () => {
  await page.goto("/courses");
  await expect(page.getByText("You have no courses yet.")).toBeVisible();
  await page.getByRole("button", { name: "New course" }).click();
  await page.getByLabel("Title").fill("FA - Financial Accounting");
  await page.getByLabel("Description").fill("Double entry, statements, groups");
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "FA - Financial Accounting" })).toBeVisible();
  courseUrl = new URL(page.url()).pathname;
  expect(courseUrl).toMatch(/^\/courses\/[a-z0-9]+$/);
  // BUG-02-a: an empty course offers "New module" once, beside the empty-state sentence.
  await expect(page.getByText("No modules yet. Add the first one.")).toBeVisible();
  await expect(page.getByRole("link", { name: "New module" })).toHaveCount(1);
});

test("a course can be renamed in a dialog, with inline validation", async () => {
  await page.goto(courseUrl);
  await page.getByRole("button", { name: "Edit “FA - Financial Accounting”" }).click();
  await page.getByLabel("Title").fill("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter a title.")).toBeVisible();
  await page.getByLabel("Title").fill("FA (F3)");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "FA (F3)" })).toBeVisible();
});

test("modules are added in order and can be reordered", async () => {
  await addModule(courseUrl, "One", NOTES);
  await addModule(courseUrl, "Two");
  await addModule(courseUrl, "Three");
  await page.goto(courseUrl);
  expect(await moduleTitles()).toEqual(["One", "Two", "Three"]);
  await expect(page.getByRole("button", { name: "Move “One” up" })).toBeDisabled();
  await page.getByRole("button", { name: "Move “Three” up" }).click();
  await expect.poll(moduleTitles).toEqual(["One", "Three", "Two"]);
  await page.reload();
  expect(await moduleTitles()).toEqual(["One", "Three", "Two"]);
});

test("the reading view renders Markdown, not raw HTML, with previous/next links", async () => {
  await page.goto(courseUrl);
  await page.getByRole("link", { name: "One", exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Depreciation" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "6,000" })).toBeVisible();
  await expect(page.locator("strong", { hasText: "(cost - residual) / life" })).toBeVisible();
  await expect(page.getByText("<b>raw html</b>")).toBeVisible();
  await page.getByRole("link", { name: /Next: Three/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Three" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Previous: One/ })).toBeVisible();
});

test("marking a module complete updates the course progress", async () => {
  await page.getByRole("button", { name: "Mark as complete" }).click();
  await expect(page.getByRole("button", { name: "Mark as not complete" })).toBeVisible();
  await page.goto("/courses");
  await expect(page.getByText("1 / 3 modules · 33%")).toBeVisible();
});

test("a module and then the course are deleted after confirmation", async () => {
  await page.goto(courseUrl);
  await page.getByRole("button", { name: "Delete “Two”" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Delete “Two”?");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect.poll(moduleTitles).toEqual(["One", "Three"]);
  await page.getByRole("button", { name: "Delete “FA (F3)”" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/courses$/);
  await expect(page.getByText("You have no courses yet.")).toBeVisible();
});

test("an unknown course shows not-found", async () => {
  // The page streams (loading.tsx), so the status is 200; the not-found screen is what the user sees.
  await page.goto("/courses/does-not-exist");
  await expect(page.getByRole("heading", { level: 1, name: "Not found" })).toBeVisible();
  await page.goto("/courses/does-not-exist/modules/nope");
  await expect(page.getByRole("heading", { level: 1, name: "Not found" })).toBeVisible();
});
