import { expect, test, type Page } from "@playwright/test";
import { insertWrittenCase, signInOwner } from "./helpers";

test.describe.configure({ mode: "serial" });

let page: Page;
let examUrl = "";

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage({ extraHTTPHeaders: { origin: "http://localhost:3100" } });
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "en", url: "http://localhost:3100" }]);
  await signInOwner(page);
  await page.goto("/courses");
  await page.getByRole("button", { name: "New course" }).first().click();
  await page.getByLabel("Title").fill("Mock course");
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mock course" })).toBeVisible();
  await page.goto(`${new URL(page.url()).pathname}/modules/new`);
  await page.getByLabel("Title").fill("Groups");
  await page.getByRole("button", { name: "Create module" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Groups" })).toBeVisible();
  const moduleUrl = new URL(page.url()).pathname;
  await page.goto(`${moduleUrl}/questions/new`);
  await page.getByLabel("Question", { exact: true }).fill("Which is an asset?");
  await page.getByLabel("Option A", { exact: true }).fill("Inventory");
  await page.getByLabel("Option B", { exact: true }).fill("Trade payables");
  await page.getByLabel("Correct: A").click();
  await page.getByRole("button", { name: "Create question" }).click();
  await expect(page.getByText("1 question", { exact: true })).toBeVisible();
  await insertWrittenCase(moduleUrl.split("/").pop() ?? "");
});

test.afterAll(async () => {
  await page.close();
});

test("an empty list offers to create a mock exam, and the form validates", async () => {
  await page.goto("/mock-exams");
  await expect(page.getByText("You have no mock exams yet.")).toBeVisible();
  await page.getByRole("link", { name: "New mock exam" }).click();
  await page.getByLabel("Duration (minutes)").fill("0");
  await page.getByRole("button", { name: "Create mock exam" }).click();
  await expect(page.getByText("Enter a title.")).toBeVisible();
  await expect(page.getByText("Enter whole minutes from 1 to 300.")).toBeVisible();
});

test("a hand-picked exam puts the single question in A and the written case in C", async () => {
  await page.getByLabel("Title").fill("Groups mock");
  // Other specs may leave more courses behind, so pick this spec's course explicitly.
  await page.getByLabel("Course").click();
  await page.getByRole("option", { name: "Mock course" }).click();
  await page.getByLabel("Duration (minutes)").fill("30");
  await page.getByText("Choose by hand").click();
  await page.getByText("Which is an asset?").click();
  await page.getByText("Pine Co group").click();
  await page.getByRole("button", { name: "Create mock exam" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Groups mock" })).toBeVisible();
  // The case (a number part and a written part) is one question with parts, as in the real exam.
  await expect(page.getByText("Section A: 1 · Section C: 1")).toBeVisible();
  await expect(page.getByText("No attempts yet.")).toBeVisible();
  examUrl = new URL(page.url()).pathname;
});

test("answers are kept across a reload and the countdown runs from the server time", async () => {
  await page.getByRole("button", { name: "Start exam" }).click();
  await expect(page.getByRole("timer")).toHaveText(/^(29|30):\d\d$/);
  await page.getByText("Inventory").click();
  await expect(page.getByText("Saved")).toBeVisible();
  await page.getByRole("button", { name: "Question 2", exact: true }).click();
  await expect(page.getByText("Case: Pine Co group")).toBeVisible();
  await expect(page.getByText("Question 2 of 2 · (a)")).toBeVisible();
  await page.getByLabel("Your answer").nth(0).fill("1,400");
  await page.getByLabel("Your answer").nth(1).fill("Goodwill is consideration plus NCI less net assets.");
  await expect(page.getByText("Saved")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Question 1, answered" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Question 2, answered" })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText(/^(29|30):\d\d$/);
});

test("submitting scores the attempt and shows every answer with its section", async () => {
  await page.getByRole("button", { name: "Submit exam" }).click();
  await expect(page.getByText("All questions are answered.")).toBeVisible();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Results: Groups mock" })).toBeVisible();
  await expect(page.getByText("2 / 12 marks · 17%")).toBeVisible();
  await expect(page.getByText("1 written answer is not marked yet.", { exact: false })).toBeVisible();
  await expect(page.getByText("Correct answer: 1500")).toBeVisible();
  await expect(page.getByText("Model answer")).toBeVisible();
});

test("self-marking a written answer updates the score and the pass mark", async () => {
  await page.getByText("Goodwill measured at fair value", { exact: false }).click();
  await page.getByText("NCI at fair value", { exact: false }).click();
  await page.getByRole("button", { name: "Save marks" }).click();
  await expect(page.getByText("10 / 12 marks · 83%")).toBeVisible();
  await expect(page.getByText("Pass", { exact: true })).toBeVisible();
});

test("the attempt appears in the history and the list shows the best score", async () => {
  await page.goto(examUrl);
  await expect(page.getByRole("cell", { name: "10 / 12 · 83%" })).toBeVisible();
  await page.goto("/mock-exams");
  await expect(page.getByText("Best: 83%")).toBeVisible();
});

test("an exam with attempts keeps its questions when edited, and delete asks first", async () => {
  await page.getByRole("link", { name: "Edit “Groups mock”" }).click();
  await expect(page.getByText("This exam has attempts", { exact: false })).toBeVisible();
  await page.getByLabel("Title").fill("Groups mock renamed");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Groups mock renamed" })).toBeVisible();
  await page.goto("/mock-exams");
  await page.getByRole("button", { name: "Delete “Groups mock renamed”" }).click();
  await expect(page.getByText("This permanently deletes the mock exam and all its attempts.")).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("You have no mock exams yet.")).toBeVisible();
});
