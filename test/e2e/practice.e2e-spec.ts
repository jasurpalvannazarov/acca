import { expect, test, type Page } from "@playwright/test";
import { signInOwner } from "./helpers";

test.describe.configure({ mode: "serial" });

let page: Page;
let moduleUrl = "";

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage({ extraHTTPHeaders: { origin: "http://localhost:3100" } });
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "en", url: "http://localhost:3100" }]);
  await signInOwner(page);
  await page.goto("/courses");
  await page.getByRole("button", { name: "New course" }).first().click();
  await page.getByLabel("Title").fill("Practice course");
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Practice course" })).toBeVisible();
  await page.goto(`${new URL(page.url()).pathname}/modules/new`);
  await page.getByLabel("Title").fill("Depreciation");
  await page.getByRole("button", { name: "Create module" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Depreciation" })).toBeVisible();
  moduleUrl = new URL(page.url()).pathname;
});

test.afterAll(async () => {
  await page.close();
});

async function chooseType(label: string): Promise<void> {
  await page.getByLabel("Question type").click();
  await page.getByRole("option", { name: label }).click();
}

test("an empty module offers to add or import questions", async () => {
  await page.goto(moduleUrl);
  await page.getByRole("link", { name: "Questions" }).click();
  await expect(page.getByText("This module has no questions yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Import questions" })).toBeVisible();
});

test("questions of all four types are created, with inline validation", async () => {
  await page.getByRole("link", { name: "Add question" }).click();
  await page.getByRole("button", { name: "Create question" }).click();
  await expect(page.getByText("Enter the question.")).toBeVisible();
  await page
    .getByLabel("Question", { exact: true })
    .fill("Annual straight-line charge: cost 20,000, residual 2,000, 4 years?");
  await page.getByLabel("Option A", { exact: true }).fill("5,000");
  await page.getByLabel("Option B", { exact: true }).fill("4,500");
  await page.getByRole("button", { name: "Create question" }).click();
  await expect(page.getByText("Mark the correct answer.")).toBeVisible();
  await page.getByLabel("Correct: B").click();
  await page.getByLabel("Explanation").fill("(20,000 - 2,000) / 4");
  await page.getByRole("button", { name: "Create question" }).click();
  await expect(page.getByText("1 question", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Add question" }).click();
  await chooseType("Number entry");
  await page.getByLabel("Question", { exact: true }).fill("Year 2 reducing balance charge on 30,000 at 20%?");
  await page.getByLabel("Correct answer").fill("4,800");
  await page.getByRole("button", { name: "Create question" }).click();
  await expect(page.getByText("2 questions")).toBeVisible();

  await page.getByRole("link", { name: "Add question" }).click();
  await chooseType("Multiple response");
  await page.getByLabel("Question", { exact: true }).fill("Which TWO are depreciated?");
  await page.getByLabel("Option A", { exact: true }).fill("Land");
  await page.getByLabel("Option B", { exact: true }).fill("Buildings");
  await page.getByLabel("Option C", { exact: true }).fill("Vehicles");
  await page.getByLabel("Correct: B").check();
  await page.getByLabel("Correct: C").check();
  await page.getByRole("button", { name: "Create question" }).click();
  await expect(page.getByText("3 questions")).toBeVisible();

  await page.getByRole("link", { name: "Add question" }).click();
  await chooseType("True / false");
  await page.getByLabel("Question", { exact: true }).fill("Depreciation sets aside cash.");
  await page.getByLabel("False").check();
  await page.getByRole("button", { name: "Create question" }).click();
  await expect(page.getByText("4 questions")).toBeVisible();
});

test("a question can be edited", async () => {
  await page.getByRole("link", { name: "Edit question 4" }).click();
  await page.getByLabel("Question", { exact: true }).fill("Depreciation sets aside cash to replace the asset.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Depreciation sets aside cash to replace the asset.")).toBeVisible();
});

test("the import shows row errors and saves nothing until the file is valid", async () => {
  const template = await page.request.get("/api/questions/import-template");
  expect(template.status()).toBe(200);
  expect(template.headers()["content-type"]).toContain("spreadsheetml");

  await page.getByRole("link", { name: "Import questions" }).click();
  const bad = "type,prompt,option_a,option_b,correct\nsingle,Good row,X,Y,A\nsingle,Bad row,X,Y,Z\n";
  await page.getByLabel("File").setInputFiles({ name: "bad.csv", mimeType: "text/csv", buffer: Buffer.from(bad) });
  await page.getByRole("button", { name: "Check file" }).click();
  await expect(page.getByText("1 valid, 1 with errors")).toBeVisible();
  await expect(page.getByRole("cell", { name: "Mark the correct answer." })).toBeVisible();
  await expect(page.getByRole("button", { name: /Save 1 questions/ })).toBeDisabled();

  const good =
    "type,prompt,option_a,option_b,correct,explanation\nsingle,Imported one,X,Y,A,Because\ntruefalse,Imported two,,,true,\n";
  await page.getByLabel("File").setInputFiles({ name: "good.csv", mimeType: "text/csv", buffer: Buffer.from(good) });
  await page.getByRole("button", { name: "Check file" }).click();
  await expect(page.getByText("2 valid, 0 with errors")).toBeVisible();
  await page.getByRole("button", { name: "Save 2 questions" }).click();
  await expect(page.getByText("6 questions")).toBeVisible();
});

test("practice never sends the answers before submitting, then gives feedback and a summary", async () => {
  await page.goto(moduleUrl);
  await page.getByRole("link", { name: "Practise (6)" }).click();
  expect(await page.content()).not.toContain("isCorrect");

  await expect(page.getByText("Question 1 of 6")).toBeVisible();
  await page.getByLabel("4,500", { exact: true }).check();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Correct" })).toContainText("(20,000 - 2,000) / 4");
  await page.getByRole("button", { name: "Next question" }).click();

  await page.getByLabel("Your answer").fill("$4,800");
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Correct" })).toBeVisible();
  await page.getByRole("button", { name: "Next question" }).click();

  await page.getByLabel("Land", { exact: true }).check();
  await page.getByLabel("Buildings", { exact: true }).check();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Not quite" })).toContainText(
    "Correct answer: Buildings, Vehicles",
  );
  await page.getByRole("button", { name: "Next question" }).click();

  await page.getByLabel("False").check();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByRole("button", { name: "Next question" }).click();
  await page.getByLabel("X", { exact: true }).check();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByRole("button", { name: "Next question" }).click();
  await page.getByLabel("True").check();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByRole("button", { name: "See result" }).click();

  await expect(page.getByText("5 of 6 correct")).toBeVisible();
  await page.getByRole("button", { name: "Practise again" }).click();
  await expect(page.getByText("Question 1 of 6")).toBeVisible();
});

test("a question is deleted after confirmation", async () => {
  await page.goto(`${moduleUrl}/questions`);
  await page.getByRole("button", { name: "Delete question 1" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("5 questions")).toBeVisible();
});
