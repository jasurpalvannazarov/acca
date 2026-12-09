import { describe, expect, it } from "vitest";
import { inLocale, localizeQuestion, localTitle } from "@/lib/content-locale";

const question = {
  prompt: "Which is an asset?",
  translations: [{ prompt: "Что из этого актив?" }],
  options: [
    { id: "a", text: "Inventory", translations: [{ text: "Запасы" }] },
    { id: "b", text: "Trade payables", translations: [] },
  ],
  case: { title: "Oak Co", scenario: "Oak Co…", translations: [{ title: "Oak Co", scenario: "Компания Oak Co…" }] },
};

describe("localizeQuestion", () => {
  it("uses the translation and keeps the English original for the EN toggle", () => {
    const q = localizeQuestion(question);
    expect(q.prompt).toBe("Что из этого актив?");
    expect(q.options).toEqual([
      { id: "a", text: "Запасы" },
      { id: "b", text: "Trade payables" },
    ]);
    expect(q.case?.scenario).toBe("Компания Oak Co…");
    expect(q.original?.prompt).toBe("Which is an asset?");
  });

  it("falls back to English with no original when nothing is translated", () => {
    const q = localizeQuestion({ ...question, translations: [], case: null });
    expect(q.prompt).toBe("Which is an asset?");
    expect(q.original).toBeNull();
  });
});

describe("helpers", () => {
  it("selects translation rows only for ru and uz", () => {
    expect(inLocale("ru")).toEqual({ where: { locale: "ru" } });
    expect(inLocale("en")).toEqual({ where: { id: "__none__" } });
  });

  it("picks a seeded title in the interface language", () => {
    expect(localTitle("FA mock 1", { ru: "FA пробный экзамен 1", uz: "FA sinov imtihoni 1" }, "uz")).toBe(
      "FA sinov imtihoni 1",
    );
    expect(localTitle("FA mock 1", null, "ru")).toBe("FA mock 1");
    expect(localTitle("My course", { ru: "" }, "ru")).toBe("My course");
  });
});
