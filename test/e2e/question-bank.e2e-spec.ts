import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";
import { E2E_ENV } from "../../playwright.config";
import { signInOwner } from "./helpers";

test.describe.configure({ mode: "serial" });

type Part = {
  id: string;
  type: "single" | "multi" | "truefalse" | "number" | "written" | "proforma";
  marks: number;
  prompt: string;
  options?: string[];
  correct?: number[] | number;
  markingGuide?: { point: string; marks: number }[];
  statements?: { title: string; lines: { label: string; answer: number }[] }[];
};
type MockFile = { title: string; sectionA: Part[]; sectionB: { parts: Part[] }[]; sectionC?: { parts: Part[] }[] };

const readMock = (folder: string): MockFile =>
  JSON.parse(readFileSync(join(process.cwd(), "prisma", "data", folder, "mock-01.json"), "utf8")) as MockFile;
/** The exam screens: a multi-task case (parts not all 2 marks) is one question with parts, as in the real exam. */
const screensOf = (mock: MockFile): Part[][] => [
  ...mock.sectionA.map((q) => [q]),
  ...[...mock.sectionB, ...(mock.sectionC ?? [])].flatMap((c) =>
    c.parts.every((p) => p.marks === 2) ? c.parts.map((p) => [p]) : [c.parts],
  ),
];

let page: Page;

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage({ extraHTTPHeaders: { origin: "http://localhost:3100" } });
  await page.context().addCookies([{ name: "NEXT_LOCALE", value: "en", url: "http://localhost:3100" }]);
  await signInOwner(page);
});

test.afterAll(async () => {
  await page.close();
});

async function count(sql: string): Promise<number> {
  const client = new Client({ connectionString: E2E_ENV.DATABASE_URL });
  await client.connect();
  try {
    const result = await client.query<{ n: string }>(sql);
    return Number(result.rows[0]?.n ?? 0);
  } finally {
    await client.end();
  }
}

/** Answers a question on screen correctly from the data file; `input` is its place among the typed answers. */
async function answer(part: Part, input = 0): Promise<void> {
  if (part.type === "proforma") {
    // FEAT-13: one figure per line of the pro forma; expenses typed in brackets are accepted too.
    for (const line of (part.statements ?? []).flatMap((s) => s.lines)) {
      await page.getByRole("textbox", { name: line.label, exact: true }).fill(String(line.answer));
    }
  } else if (part.type === "number") {
    await page.getByLabel("Your answer").nth(input).fill(String(part.correct));
  } else if (part.type === "written") {
    await page.getByLabel("Your answer").nth(input).fill("My answer covers every point of the marking guide.");
  } else {
    const correct = Array.isArray(part.correct) ? part.correct : [];
    for (const index of correct) {
      const text = part.options?.[index] ?? "";
      const role = part.type === "multi" ? "checkbox" : "radio";
      await page.getByRole(role, { name: text, exact: true }).click();
    }
  }
}

async function takeMock(mock: MockFile): Promise<void> {
  await page.goto("/mock-exams");
  await page.getByRole("link", { name: mock.title, exact: true }).click();
  await page.getByRole("button", { name: "Start exam" }).click();
  const screens = screensOf(mock);
  for (const [index, parts] of screens.entries()) {
    await expect(page.getByText(`Question ${index + 1} of ${screens.length}`).first()).toBeVisible();
    let input = 0;
    for (const part of parts) {
      await answer(part, input);
      if (part.type === "number" || part.type === "written") input += 1;
    }
    if (index < screens.length - 1) await page.getByRole("button", { name: "Next", exact: true }).click();
  }
  await page.getByRole("button", { name: "Submit exam" }).click();
  await expect(page.getByText("All questions are answered.")).toBeVisible();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Results: ${mock.title}` })).toBeVisible();
}

test("the seed loads both banks for the account and a second run duplicates nothing", async () => {
  const env = { ...process.env, ...E2E_ENV };
  execSync("npm run -s seed", { env, stdio: "pipe" });
  const output = execSync("npm run -s seed", { env, encoding: "utf8" });
  expect(output).toContain("Seeded FA — Financial Accounting: 397 questions, 20 cases, 10 mock exams");
  expect(output).toContain("Seeded FR — Financial Reporting: 430 questions, 50 cases, 10 mock exams");
  // FEAT-15: the admin's private set (prisma/data/fa-new) is seeded too, into its own course.
  expect(output).toMatch(/Seeded FA — new mocks: \d+ questions, \d+ cases, \d+ mock exams/);
  const privateQuestions = await count("SELECT count(*) AS n FROM questions WHERE external_id LIKE 'FA-N%'");
  expect(privateQuestions).toBeGreaterThan(0);
  expect(await count("SELECT count(*) AS n FROM questions WHERE external_id IS NOT NULL")).toBe(827 + privateQuestions);
  expect(
    await count(
      "SELECT count(*) AS n FROM mock_exams WHERE external_id IS NOT NULL AND external_id NOT LIKE 'FA-N%' AND kind = 'MOCK'",
    ),
  ).toBe(20);
  // FEAT-12: FA has 4 part tests and 19 topic tests; FR keeps its 2 section tests.
  expect(await count("SELECT count(*) AS n FROM mock_exams WHERE kind = 'SECTION_TEST'")).toBe(6);
  expect(await count("SELECT count(*) AS n FROM mock_exams WHERE kind = 'TOPIC_TEST'")).toBe(19);
  expect(await count("SELECT count(*) AS n FROM modules WHERE part IS NOT NULL")).toBe(19);
  expect(
    await count(
      "SELECT count(*) AS n FROM courses WHERE title IN ('FA — Financial Accounting', 'FR — Financial Reporting')",
    ),
  ).toBe(2);
  await page.goto("/courses");
  await expect(page.getByRole("link", { name: "FA — Financial Accounting" })).toBeVisible();
  await expect(page.getByRole("link", { name: "FR — Financial Reporting" })).toBeVisible();
});

test("an FA mock answered correctly scores 100%", async () => {
  test.setTimeout(180_000);
  await takeMock(readMock("fa"));
  await expect(page.getByText("100 / 100 marks · 100%")).toBeVisible();
  await expect(page.getByText("Pass", { exact: true })).toBeVisible();
});

test("FA Section B follows the specimen: question 37 is a statement answered line by line (FEAT-13)", async () => {
  await page.goto("/mock-exams");
  await page.getByRole("link", { name: "FA mock 1", exact: true }).click();
  await page.getByRole("button", { name: "Start exam" }).click();
  await page.getByRole("button", { name: "Question 36", exact: true }).click();
  await expect(page.getByText("Question 36 of 37 · (d)")).toBeVisible();
  await page.getByRole("button", { name: "Question 37", exact: true }).click();
  await expect(
    page.getByText("Birch Co: statement of profit or loss for the year ended 31 March 20X9 ($000)"),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "Revenue", exact: true }).fill("820");
  await page.getByRole("textbox", { name: "Cost of sales", exact: true }).fill("(450)");
  await page.getByRole("textbox", { name: "Administrative expenses", exact: true }).fill("96");
  await expect(page.getByText("Saved")).toBeVisible();
  await page.getByRole("button", { name: "Submit exam" }).click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  // Two of fifteen lines are right: 2 marks.
  await expect(page.getByText("2 / 100 marks · 2%")).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Your figure" }).first()).toBeVisible();
  await expect(page.getByText("Workings").first()).toBeVisible();
});

test("an FR mock scores its objective parts, then the written parts are self-marked to 100%", async () => {
  test.setTimeout(180_000);
  const mock = readMock("fr");
  await takeMock(mock);
  const written = screensOf(mock)
    .flat()
    .filter((p) => p.type === "written");
  const writtenMarks = written.reduce((sum, p) => sum + (p.markingGuide ?? []).reduce((s, g) => s + g.marks, 0), 0);
  await expect(page.getByText(`${100 - writtenMarks} / 100 marks`)).toBeVisible();
  await expect(page.getByText(/written answers? (is|are) not marked yet/)).toBeVisible();
  for (const part of written) {
    const item = page.getByRole("listitem").filter({ hasText: part.prompt.slice(0, 60) });
    for (const point of part.markingGuide ?? []) {
      await item.getByRole("checkbox", { name: point.point }).click();
    }
    await item.getByRole("button", { name: "Save marks" }).click();
    await expect(item.getByText(/· Marked$/)).toBeVisible();
  }
  await expect(page.getByText("100 / 100 marks · 100%")).toBeVisible();
  await expect(page.getByText("Pass", { exact: true })).toBeVisible();
});

test("a large seeded module lists its questions 50 per page (BUG-03-c)", async () => {
  await page.goto("/courses");
  await page.getByRole("link", { name: "FR — Financial Reporting" }).click();
  await page.getByRole("link", { name: "B. Accounting for transactions in financial statements", exact: true }).click();
  await page.getByRole("link", { name: "Questions" }).click();
  await expect(page.getByText("Page 1 of 5")).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete question 50" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete question 51" })).toHaveCount(0);
  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page.getByText("Page 2 of 5")).toBeVisible();
  await expect(page).toHaveURL(/\?page=2$/);
  await expect(page.getByRole("button", { name: "Delete question 51" })).toBeVisible();
  await page.getByRole("link", { name: "Previous page" }).click();
  await expect(page.getByText("Page 1 of 5")).toBeVisible();
});

test("a seeded module shows its lesson in the interface language (FEAT-08)", async () => {
  await page.goto("/courses");
  await page.getByRole("link", { name: "FA — Financial Accounting" }).click();
  await page
    .getByRole("link", { name: "Theory, regulatory and conceptual framework (Chapters 1–2)", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Why financial reporting exists" })).toBeVisible();
  await page.getByRole("button", { name: "Русский" }).click();
  await expect(page.getByRole("heading", { name: "Зачем нужна финансовая отчётность" })).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: /Теория, регулирование и концептуальные основы/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Oʻzbekcha" }).click();
  await expect(page.getByRole("heading", { name: "Moliyaviy hisobot nima uchun kerak" })).toBeVisible();
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { name: "Why financial reporting exists" })).toBeVisible();
});

test("FA follows the schedule: parts of topics, a topic test after each topic, a part test after each part (FEAT-12)", async () => {
  await page.goto("/courses");
  await page.getByRole("link", { name: "FA — Financial Accounting" }).click();
  await expect(page.getByRole("heading", { name: "Learning path" })).toBeVisible();
  for (const part of [1, 2, 3, 4]) await expect(page.getByRole("heading", { name: `Part ${part}` })).toBeVisible();
  const part1 = page.getByRole("region", { name: "Part 1" }).getByRole("listitem");
  const titles = await part1.allInnerTexts();
  const indexOf = (text: string) => titles.findIndex((t) => t.includes(text));
  expect(indexOf("Double entry bookkeeping (Chapter 3)")).toBe(0);
  expect(indexOf("Test: Double entry bookkeeping (Chapter 3)")).toBe(1);
  expect(titles[1]?.toLowerCase()).toContain("topic test");
  expect(indexOf("FA part 1 test")).toBe(titles.length - 1);
  expect(titles[titles.length - 1]?.toLowerCase()).toContain("part test");
  await expect(page.getByText("0 / 6 topics studied")).toBeVisible();

  // A topic test: about 10 questions, no countdown, results with explanations.
  await page.getByRole("link", { name: "Test: Sales tax, discounts and returns (Chapter 4)", exact: true }).click();
  await expect(page.getByText("no time limit", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Start exam" }).click();
  await expect(page.getByText("Question 1 of 10")).toBeVisible();
  await expect(page.getByText("No time limit")).toBeVisible();
  await expect(page.getByRole("timer")).toHaveCount(0);
  await page.getByLabel("Your answer").fill("2,400");
  await page.getByRole("button", { name: "Submit exam" }).click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByText("0 / 20 marks · 0%")).toBeVisible();
  await expect(page.getByText("use 20/120", { exact: false })).toBeVisible();

  // A part test is sat like a mock: 30 questions, 54 minutes.
  await page.goto("/mock-exams");
  await expect(page.getByRole("heading", { name: "Section tests" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Topic tests" })).toBeVisible();
  await page.getByRole("link", { name: "FA part 3 test", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "FA part 3 test" })).toBeVisible();
  // The real FA format: 35 Section A questions + 2 Section B questions, 2 hours.
  await expect(page.getByText(/37 questions · \d+ marks · 120 min · pass 50%/)).toBeVisible();
  await page.getByRole("button", { name: "Start exam" }).click();
  await expect(page.getByText("Question 1 of 37")).toBeVisible();
  await page.getByRole("button", { name: "Question 36", exact: true }).click();
  await expect(page.getByText("Question 36 of 37", { exact: false }).first()).toBeVisible();
  await expect(page.getByRole("timer")).toBeVisible();
});

test("a wrong practice answer explains why it is wrong (FEAT-10)", async () => {
  await page.goto("/courses");
  await page.getByRole("link", { name: "FA — Financial Accounting" }).click();
  await page
    .getByRole("link", { name: "Theory, regulatory and conceptual framework (Chapters 1–2)", exact: true })
    .click();
  await page.getByRole("link", { name: /^Practise/ }).click();
  await page.getByRole("radio", { name: "The IFRS Foundation", exact: true }).click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByText("Why your answer is wrong")).toBeVisible();
  await expect(page.getByText("does not write the standards itself", { exact: false })).toBeVisible();

  await page.goto("/courses");
  await page.getByRole("link", { name: "FA — Financial Accounting" }).click();
  await page.getByRole("link", { name: "Sales tax, discounts and returns (Chapter 4)", exact: true }).click();
  await page.getByRole("link", { name: /^Practise/ }).click();
  await page.getByLabel("Your answer").fill("2,400");
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByText("use 20/120", { exact: false })).toBeVisible();
});

test("study content stays in English with the translation underneath (FEAT-11)", async () => {
  await page.goto("/courses");
  await page.getByRole("link", { name: "FA — Financial Accounting" }).click();
  await page
    .getByRole("link", { name: "Theory, regulatory and conceptual framework (Chapters 1–2)", exact: true })
    .click();
  await page.getByRole("button", { name: "Русский" }).click();
  // The module title: English first, its translation under it.
  // Read as two phrases, each in its own language (BUG-11-a).
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText(
    "Theory, regulatory and conceptual framework (Chapters 1–2) Теория, регулирование и концептуальные основы (главы 1–2)",
  );
  await expect(h1.locator('[lang="en"]')).toHaveText("Theory, regulatory and conceptual framework (Chapters 1–2)");
  await expect(h1.locator('[lang="ru"]')).toHaveText("Теория, регулирование и концептуальные основы (главы 1–2)");
  await page.getByRole("link", { name: /^Практика/ }).click();
  await expect(page.getByText("Which body is responsible for developing and issuing IFRS Standards?")).toBeVisible();
  await expect(page.getByText("Какой орган отвечает за разработку и выпуск стандартов МСФО (IFRS)?")).toBeVisible();
  await expect(page.getByText("Which body is responsible for developing and issuing IFRS Standards?")).toHaveAttribute(
    "lang",
    "en",
  );
  await expect(page.getByText("Какой орган отвечает за разработку и выпуск стандартов МСФО (IFRS)?")).toHaveAttribute(
    "lang",
    "ru",
  );
  await expect(page.getByRole("button", { name: "Оригинал (EN)" })).toHaveCount(0);
  await page.getByRole("radio", { name: /Фонд МСФО \(IFRS Foundation\)/ }).click();
  await page.getByRole("button", { name: "Проверить" }).click();
  await expect(page.getByText("Почему ваш ответ неверен")).toBeVisible();
  await expect(page.getByText("но сам их не пишет", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByText("Which body is responsible for developing and issuing IFRS Standards?")).toBeVisible();
  await expect(page.getByText("Какой орган отвечает за разработку и выпуск стандартов МСФО (IFRS)?")).toHaveCount(0);
});

test("a topic shows its own chapter lesson in the interface language (FEAT-12)", async () => {
  await page.goto("/courses");
  await page.getByRole("link", { name: "FA — Financial Accounting" }).click();
  await page.getByRole("link", { name: "Sales tax, discounts and returns (Chapter 4)", exact: true }).click();
  await expect(page.getByRole("heading", { name: "How sales tax works" })).toBeVisible();
  await page.getByRole("button", { name: "Русский" }).click();
  await expect(page.getByRole("heading", { name: "Как работает налог с продаж" })).toBeVisible();
  await page.getByRole("button", { name: "English" }).click();
});

test("a topic test has no edit button and its edit page leads back to the test (BUG-12-a)", async () => {
  await page.goto("/mock-exams");
  await page.getByRole("link", { name: "Test: Inventory (Chapter 5)", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Test: Inventory/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Edit/ })).toHaveCount(0);
  const testUrl = new URL(page.url()).pathname;
  await page.goto(`${testUrl}/edit`);
  await expect(page).toHaveURL(new RegExp(`${testUrl}$`));
});

test("a bank mock cannot be deleted, but its attempts can; mocks are listed 1 to 10", async () => {
  await page.goto("/mock-exams");
  await expect(page.getByRole("link", { name: "FA mock 10", exact: true })).toBeVisible();
  const titles = await page.getByRole("link", { name: /^FA mock \d+$/ }).allInnerTexts();
  expect(titles).toEqual(Array.from({ length: 10 }, (_, i) => `FA mock ${i + 1}`));
  await expect(page.getByRole("button", { name: "Delete “FA mock 1”" })).toHaveCount(0);
  await page.getByRole("link", { name: "FA mock 1", exact: true }).click();
  await expect(page.getByRole("button", { name: "Delete “FA mock 1”" })).toHaveCount(0);
  const attempts = page.getByRole("button", { name: /^Delete the attempt of/ });
  await expect(attempts.first()).toBeVisible();
  const before = await attempts.count();
  expect(before).toBeGreaterThan(0);
  await attempts.first().click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("Attempt deleted")).toBeVisible();
  await expect(attempts).toHaveCount(before - 1);
  await expect(page.getByRole("heading", { level: 1, name: /FA mock 1/ })).toBeVisible();
});
