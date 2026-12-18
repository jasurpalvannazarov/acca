import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  formatErrors,
  headingOutline,
  LESSON_LOCALES,
  lessonErrors,
  missingOptionNotes,
  mockFileSchema,
  numbersIn,
  translationErrors,
  type MockFile,
  objectiveQuestionSchema,
  PAPERS,
  pickPartTestQuestions,
  pickSectionTestQuestions,
  pickTopicTestQuestions,
  sectionTestTitle,
  topicPlanErrors,
  topicPlanSchema,
  topicsOf,
  toStoredParts,
  validateBank,
  type LessonFile,
  type Paper,
} from "@/features/question-bank/schema";

function loadFiles(paper: Paper): { name: string; content: unknown }[] {
  const dir = join(process.cwd(), "prisma", "data", paper.toLowerCase());
  return readdirSync(dir)
    .filter((name) => /^mock-\d{2}\.json$/.test(name))
    .sort()
    .map((name) => ({ name, content: JSON.parse(readFileSync(join(dir, name), "utf8")) as unknown }));
}

describe.each(["FA", "FR"] as const)("%s data files", (paper) => {
  it("all 10 mocks follow the real exam format with unique ids", () => {
    const files = loadFiles(paper);
    expect(files).toHaveLength(10);
    const { mocks, errors } = validateBank(paper, files);
    expect(errors).toEqual([]);
    expect(mocks).toHaveLength(10);
  });
});

describe("question bank rules", () => {
  const fa = loadFiles("FA")[0]?.content as Record<string, unknown>;

  it("reports a broken option rule, a wrong count and a duplicate id", () => {
    const mock = mockFileSchema.parse(fa);
    const [first, ...rest] = mock.sectionA;
    const broken = { ...mock, sectionA: [{ ...first, id: rest[0]?.id }, ...rest.slice(0, 33)] };
    const { errors } = validateBank("FA", [{ name: "mock-x.json", content: broken }]);
    expect(errors).toEqual(
      expect.arrayContaining([
        "mock-x.json: FA-M01: section A needs 35 questions",
        expect.stringContaining("duplicate id"),
      ]),
    );
    const badSingle = { ...first, type: "single", options: ["a", "b"], correct: [0, 1] };
    expect(mockFileSchema.safeParse({ ...fa, sectionA: [badSingle] }).success).toBe(false);
  });

  it("refuses a written part whose guide does not add up, and FR sections in an FA file", () => {
    const fr = mockFileSchema.parse(loadFiles("FR")[0]?.content);
    const c1 = fr.sectionC?.[0];
    const written = c1?.parts.find((p) => p.type === "written");
    expect(written).toBeDefined();
    const wrong = { ...written, markingGuide: [{ point: "x", marks: 1 }] };
    expect(mockFileSchema.safeParse({ ...fr, sectionC: [{ ...c1, parts: [wrong] }] }).success).toBe(false);
    expect(formatErrors("FA", fr)).toEqual(expect.arrayContaining([expect.stringContaining("FA has no section C")]));
  });

  it("maps file questions to stored options and answers", () => {
    expect(
      toStoredParts({
        id: "FA-M01-A01",
        type: "multi",
        marks: 2,
        prompt: "P",
        explanation: "E",
        options: ["a", "b", "c"],
        correct: [0, 2],
      }),
    ).toEqual({
      type: "MULTIPLE",
      numberAnswer: null,
      commonMistakes: null,
      options: [
        { text: "a", isCorrect: true, position: 1, note: null },
        { text: "b", isCorrect: false, position: 2, note: null },
        { text: "c", isCorrect: true, position: 3, note: null },
      ],
    });
    expect(
      toStoredParts({ id: "FA-M01-A02", type: "number", marks: 2, prompt: "P", explanation: "E", correct: -1500.5 }),
    ).toMatchObject({
      type: "NUMBER",
      numberAnswer: "-1500.5",
    });
  });
});

describe("every answer in the files is accepted by the shared marking", () => {
  it.each(["FA", "FR"] as const)(
    "%s: all objective parts score full marks with their own correct answer",
    async (paper) => {
      const { markAnswer } = await import("@/lib/marking");
      const { mocks } = validateBank(paper, loadFiles(paper));
      const parts = mocks.flatMap((m) => [
        ...m.sectionA,
        ...[...m.sectionB, ...(m.sectionC ?? [])].flatMap((c) => c.parts),
      ]);
      const { markStatements } = await import("@/lib/statements");
      const wrong = parts.filter((part) => {
        if (part.type === "written") return false;
        // FEAT-13: a statement part scores its full marks when every line is typed as the answer ("(450)" too).
        if (part.type === "proforma") {
          const typed = part.statements.flatMap((s) =>
            s.lines.map((l, i) => (i % 2 ? `(${l.answer})` : String(l.answer))),
          );
          return markStatements(part.statements, typed).points !== part.marks;
        }
        const stored = toStoredParts(part);
        const ids = stored.options.map((o) => String(o.position));
        const correctIds = stored.options.filter((o) => o.isCorrect).map((o) => String(o.position));
        const question = { type: stored.type, correctOptionIds: correctIds, numberAnswer: stored.numberAnswer };
        const given =
          part.type === "number"
            ? { optionIds: [], number: String(part.correct) }
            : { optionIds: correctIds, number: null };
        return ids.length + (stored.numberAnswer ? 1 : 0) === 0 || !markAnswer(question, given);
      });
      expect(wrong.map((p) => p.id)).toEqual([]);
    },
  );
});

describe("FA cash-flow statements (BUG-13-a)", () => {
  it("add back finance costs on their own line, so the lines reach net cash from operating activities", () => {
    const { mocks } = validateBank("FA", loadFiles("FA"));
    const cashFlows = mocks
      .flatMap((m) => m.sectionB.flatMap((c) => c.parts))
      .flatMap((p) => (p.type === "proforma" ? p.statements : []))
      .filter((s) => /statement of cash flows/i.test(s.title));
    expect(cashFlows.length).toBeGreaterThanOrEqual(3);
    const labels = cashFlows.map((s) => s.lines.map((l) => l.label));
    for (const lines of labels) {
      const finance = lines.indexOf("Finance costs");
      expect(finance, lines.join(" | ")).toBe(lines.indexOf("Profit before tax") + 1);
      expect(lines).not.toContain("Cash generated from operations");
      expect(lines.indexOf("Interest paid")).toBeLessThan(lines.indexOf("Net cash from operating activities"));
    }
  });
});

describe("FR section B format", () => {
  it("needs five 2-mark parts per case", () => {
    const fr = mockFileSchema.parse(loadFiles("FR")[0]?.content);
    const [first, ...rest] = fr.sectionB;
    const merged = {
      ...first,
      parts: (first?.parts ?? []).map((p, i) => (i === 0 ? { ...p, marks: 4 } : p)).slice(0, 4),
    };
    const errors = formatErrors("FR", { ...fr, sectionB: [merged as (typeof fr.sectionB)[number], ...rest] });
    expect(errors).toContain("FR-M01-B1: needs 5 parts of 2 marks");
  });
});

describe("lessons (FEAT-08)", () => {
  const body = (title: string, sections: string[]) =>
    [`# ${title}`, "", ...sections.flatMap((h) => [`## ${h}`, "", "Text ".repeat(100), ""])].join("\n");
  const lessonsFor = (areas: string[], override?: Partial<LessonFile>) =>
    areas.flatMap((area) =>
      LESSON_LOCALES.map((locale) => ({ area, locale, body: body(area, ["One", "Two"]), ...override })),
    );

  it("reads the heading structure, ignoring code fences", () => {
    expect(headingOutline("# T\n## A\n```\n# not a heading\n```\n### B")).toEqual(["#", "##", "###"]);
  });

  it("accepts a complete set of lessons", () => {
    expect(lessonErrors("FR", lessonsFor(["A", "B", "C", "D"]))).toEqual([]);
  });

  it("reports a missing language, a different structure and raw HTML", () => {
    const lessons = lessonsFor(["A", "B", "C", "D"]).filter((l) => !(l.area === "D" && l.locale === "uz"));
    const changed = lessons.map((l) =>
      l.area === "B" && l.locale === "ru"
        ? { ...l, body: body("B", ["One"]) }
        : l.area === "C" && l.locale === "en"
          ? { ...l, body: `${l.body}\n<script>x</script>` }
          : l,
    );
    expect(lessonErrors("FR", changed)).toEqual([
      "fr/lessons/B: the languages have different heading structures",
      "fr/lessons/C.en.md: raw HTML is not allowed",
      "fr/lessons/D.uz.md: missing",
    ]);
  });
});

describe.each(["FA", "FR"] as const)("%s lesson files (FEAT-08)", (paper) => {
  it("every area has a lesson in uz, ru and en with the same structure", () => {
    const dir = join(process.cwd(), "prisma", "data", paper.toLowerCase(), "lessons");
    const lessons = readdirSync(dir).flatMap((name) => {
      const match = /^([A-Z])\.(uz|ru|en)\.md$/.exec(name);
      const locale = LESSON_LOCALES.find((l) => l === match?.[2]);
      return match?.[1] && locale ? [{ area: match[1], locale, body: readFileSync(join(dir, name), "utf8") }] : [];
    });
    expect(lessons).toHaveLength(Object.keys(PAPERS[paper].areas).length * 3);
    expect(lessonErrors(paper, lessons)).toEqual([]);
  });
});

describe("section tests (FEAT-09)", () => {
  it("draws 25 questions in turn from every area of the group, the same way each time", () => {
    const mocks = validateBank("FA", loadFiles("FA")).mocks;
    const ids = pickSectionTestQuestions(mocks, ["A", "B", "C"]);
    expect(ids).toHaveLength(25);
    expect(new Set(ids).size).toBe(25);
    const areaOf = new Map(mocks.flatMap((m) => m.sectionA.map((q) => [q.id, q.area] as const)));
    expect(ids.slice(0, 3).map((id) => areaOf.get(id))).toEqual(["A", "B", "C"]);
    expect(pickSectionTestQuestions(mocks, ["A", "B", "C"])).toEqual(ids);
  });

  it("returns what there is when an area group is small, and names the test by its areas", () => {
    const mocks = validateBank("FA", loadFiles("FA")).mocks.slice(0, 1);
    expect(pickSectionTestQuestions(mocks, ["A"]).length).toBeLessThan(25);
    expect(sectionTestTitle("FA", 1, ["D", "E"])).toBe("FA section test 2: D–E");
  });

  it("every configured group has at least 25 questions", () => {
    for (const paper of ["FA", "FR"] as const) {
      const mocks = validateBank(paper, loadFiles(paper)).mocks;
      for (const test of PAPERS[paper].sectionTests) {
        expect(pickSectionTestQuestions(mocks, test.areas)).toHaveLength(25);
      }
    }
  });
});

describe("mistake notes in the data files (FEAT-10)", () => {
  const single = {
    id: "FA-M01-A01",
    type: "single" as const,
    marks: 2,
    prompt: "P",
    explanation: "E",
    options: ["Right", "Wrong"],
    correct: [0],
  };

  it("needs a note for every wrong option and none for the correct one", () => {
    expect(objectiveQuestionSchema.safeParse({ ...single, optionNotes: [null, "Why wrong"] }).success).toBe(true);
    expect(objectiveQuestionSchema.safeParse({ ...single, optionNotes: ["x", "Why wrong"] }).success).toBe(false);
    expect(objectiveQuestionSchema.safeParse({ ...single, optionNotes: [null, null] }).success).toBe(false);
    expect(objectiveQuestionSchema.safeParse({ ...single, optionNotes: [null] }).success).toBe(false);
  });

  it("stores the notes with the options and the typical wrong numbers with the question", () => {
    expect(toStoredParts({ ...single, optionNotes: [null, "Why wrong"] }).options[1]?.note).toBe("Why wrong");
    const number = {
      id: "FA-M01-A02",
      type: "number" as const,
      marks: 2,
      prompt: "P",
      explanation: "E",
      correct: 4500,
    };
    const mistakes = [{ answer: 5000, note: "Residual value ignored" }];
    expect(toStoredParts({ ...number, commonMistakes: mistakes }).commonMistakes).toEqual(mistakes);
    expect(
      objectiveQuestionSchema.safeParse({ ...number, commonMistakes: [{ answer: 4500, note: "x" }] }).success,
    ).toBe(false);
  });

  it.each(["FA", "FR"] as const)("%s: every choice question has its option notes", (paper) => {
    expect(missingOptionNotes(validateBank(paper, loadFiles(paper)).mocks)).toEqual([]);
  });
});

describe("content translations (FEAT-11)", () => {
  const mock = (): MockFile => mockFileSchema.parse(loadFiles("FA")[0]?.content);

  it("reads the numbers of a text the same way in every language", () => {
    expect(numbersIn("Sales of $36,000 at 20% in 20X5")).toEqual(numbersIn("Продажи на $36,000 по 20% в 20X5"));
    expect(numbersIn("$1,200")).not.toEqual(numbersIn("$1,300"));
  });

  it("reports missing items and changed numbers", () => {
    const m = mock();
    const [first] = m.sectionA;
    const raw = {
      questions: {
        [first?.id ?? ""]: {
          prompt: "Какой орган разрабатывает стандарты IFRS? 1999",
          options: ["a", "b", "c", "d"],
          explanation: "x",
          optionNotes: first?.type === "single" ? (first.optionNotes ?? null) : null,
        },
      },
      cases: {},
    };
    const errors = translationErrors(m, raw, "ru");
    expect(errors).toEqual(
      expect.arrayContaining([`${first?.id}.ru.prompt: numbers differ`, `${m.sectionA[1]?.id}.ru: missing`]),
    );
  });

  it.each(["FA", "FR"] as const)(
    "%s: every translation file that exists is complete and keeps the numbers",
    (paper) => {
      const dir = join(process.cwd(), "prisma", "data", paper.toLowerCase(), "i18n");
      const mocks = validateBank(paper, loadFiles(paper)).mocks;
      const errors = (["ru", "uz"] as const).flatMap((locale) =>
        mocks.flatMap((m) => {
          const path = join(dir, locale, `mock-${m.id.slice(-2)}.json`);
          return existsSync(path)
            ? translationErrors(m, JSON.parse(readFileSync(path, "utf8")) as unknown, locale)
            : [];
        }),
      );
      expect(errors).toEqual([]);
    },
  );
});

describe("FA topics, topic tests and part tests (FEAT-12)", () => {
  const dir = join(process.cwd(), "prisma", "data", "fa");
  const mocks = validateBank("FA", loadFiles("FA")).mocks;
  const extras = [mockFileSchema.parse(JSON.parse(readFileSync(join(dir, "topic-questions.json"), "utf8")))];
  const bank = [...mocks, ...extras];
  const plan = topicPlanSchema.parse(JSON.parse(readFileSync(join(dir, "topics.json"), "utf8")));

  it("assigns every question and case to one known topic, with at least 10 questions per topic", () => {
    expect(topicPlanErrors(plan, bank)).toEqual([]);
    expect(plan.parts.map((p) => p.topics.length)).toEqual([6, 5, 4, 4]);
    expect(topicsOf(plan)[0]).toMatchObject({ id: "FA-CH03", part: 1, lesson: "C" });
  });

  it("the extra topic questions carry option notes and ru/uz translations", () => {
    expect(missingOptionNotes(extras)).toEqual([]);
    for (const locale of ["ru", "uz"] as const) {
      const raw: unknown = JSON.parse(readFileSync(join(dir, "i18n", locale, "mock-00.json"), "utf8"));
      expect(translationErrors(extras[0] as MockFile, raw, locale)).toEqual([]);
    }
  });

  it("reports an unassigned question, an unknown topic and a thin topic", () => {
    const broken = { ...plan, assign: { ...plan.assign, "FA-M01-A01": "FA-CH99" } };
    delete (broken.assign as Record<string, string>)["FA-M01-A02"];
    const errors = topicPlanErrors(broken, bank);
    expect(errors).toContain("FA-M01-A01: unknown topic FA-CH99");
    expect(errors).toContain("FA-M01-A02: no topic");
    expect(errors.some((e) => e.startsWith("FA-CH20: only"))).toBe(false);
    expect(topicPlanErrors(plan, mocks).some((e) => e.startsWith("FA-CH20: only 4"))).toBe(true);
  });

  it("a topic test takes the topic's first 10 questions, the same way each time", () => {
    const picked = pickTopicTestQuestions(plan, bank, "FA-CH04");
    expect(picked).toHaveLength(10);
    expect(picked[0]).toBe("FA-M01-A06");
    expect(picked.every((id) => plan.assign[id] === "FA-CH04")).toBe(true);
    expect(pickTopicTestQuestions(plan, bank, "FA-CH04")).toEqual(picked);
  });

  it("a part test follows the real format: 35 Section A questions, and 2 cases in parts 3 and 4", () => {
    for (const part of [1, 2, 3, 4]) {
      const { caseIds, caseParts, sectionA } = pickPartTestQuestions(plan, bank, part);
      const topics = new Set(plan.parts.find((p) => p.number === part)?.topics.map((t) => t.id));
      expect(sectionA).toHaveLength(35);
      expect(new Set(sectionA).size).toBe(35);
      expect(sectionA.every((id) => topics.has(plan.assign[id] ?? ""))).toBe(true);
      expect(caseIds).toHaveLength(part >= 3 ? 2 : 0);
      expect(caseIds.every((id) => topics.has(plan.assign[id] ?? ""))).toBe(true);
      // Two different cases, with their parts.
      expect(new Set(caseIds).size).toBe(caseIds.length);
      expect(caseParts.length).toBeGreaterThanOrEqual(caseIds.length);
    }
  });
});

describe("FA new mocks, the admin's private set (FEAT-15)", () => {
  const dir = join(process.cwd(), "prisma", "data", "fa-new");
  const files = readdirSync(dir)
    .filter((name) => /^mock-\d{2}\.json$/.test(name))
    .sort()
    .map((name) => ({ name, content: JSON.parse(readFileSync(join(dir, name), "utf8")) as unknown }));

  it("follows the real FA exam format with ids FA-N01… and titles FA new mock 1…", () => {
    const { mocks, errors } = validateBank("FA", files);
    expect(errors).toEqual([]);
    expect(mocks.length).toBeGreaterThan(0);
    mocks.forEach((m, i) => {
      expect(m.id).toBe(`FA-N${String(i + 1).padStart(2, "0")}`);
      expect(m.title).toBe(`FA new mock ${i + 1}`);
    });
  });

  it("has a why-wrong note for every wrong option, and ru/uz translations with the same numbers", () => {
    const { mocks } = validateBank("FA", files);
    expect(missingOptionNotes(mocks)).toEqual([]);
    const errors = (["ru", "uz"] as const).flatMap((locale) =>
      mocks.flatMap((m) => {
        const path = join(dir, "i18n", locale, `mock-${m.id.slice(-2)}.json`);
        return existsSync(path)
          ? translationErrors(m, JSON.parse(readFileSync(path, "utf8")) as unknown, locale)
          : [`${m.id}.${locale}: missing file`];
      }),
    );
    expect(errors).toEqual([]);
  });

  it("is all new: no question repeats a prompt of the shared FA bank", () => {
    const bank = new Set(validateBank("FA", loadFiles("FA")).mocks.flatMap((m) => m.sectionA.map((q) => q.prompt)));
    const repeats = validateBank("FA", files).mocks.flatMap((m) => m.sectionA.filter((q) => bank.has(q.prompt)));
    expect(repeats.map((q) => q.id)).toEqual([]);
  });

  it("scores full marks with every correct answer", async () => {
    const { markAnswer } = await import("@/lib/marking");
    const { markStatements } = await import("@/lib/statements");
    const parts = validateBank("FA", files).mocks.flatMap((m) => [
      ...m.sectionA,
      ...m.sectionB.flatMap((c) => c.parts),
    ]);
    const wrong = parts.filter((part) => {
      if (part.type === "written") return true;
      if (part.type === "proforma") {
        const typed = part.statements.flatMap((st) => st.lines.map((l) => String(l.answer)));
        return markStatements(part.statements, typed).points !== part.marks;
      }
      const stored = toStoredParts(part);
      const correctIds = stored.options.filter((o) => o.isCorrect).map((o) => String(o.position));
      const question = { type: stored.type, correctOptionIds: correctIds, numberAnswer: stored.numberAnswer };
      const given =
        part.type === "number"
          ? { optionIds: [], number: String(part.correct) }
          : { optionIds: correctIds, number: null };
      return !markAnswer(question, given);
    });
    expect(wrong.map((p) => p.id)).toEqual([]);
  });
});
