import { describe, expect, it } from "vitest";
import {
  inLocale,
  localizeQuestion,
  optionTranslation,
  pairNotes,
  titleTranslation,
  translationOf,
} from "@/lib/content-locale";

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
  it("keeps English as the main text and carries the translation alongside", () => {
    const q = localizeQuestion(question);
    expect(q.prompt).toBe("Which is an asset?");
    expect(q.options).toEqual([
      { id: "a", text: "Inventory" },
      { id: "b", text: "Trade payables" },
    ]);
    expect(q.case?.scenario).toBe("Oak Co…");
    expect(q.translation?.prompt).toBe("Что из этого актив?");
    expect(q.translation?.case?.scenario).toBe("Компания Oak Co…");
    expect(optionTranslation(q.translation, "a", "Inventory")).toBe("Запасы");
    // An option without a translation row shows no translation (not the English twice).
    expect(optionTranslation(q.translation, "b", "Trade payables")).toBeNull();
  });

  it("has no translation when nothing is translated (English interface)", () => {
    const q = localizeQuestion({ ...question, translations: [], case: null });
    expect(q.prompt).toBe("Which is an asset?");
    expect(q.translation).toBeNull();
  });
});

describe("helpers", () => {
  it("selects translation rows only for ru and uz", () => {
    expect(inLocale("ru")).toEqual({ where: { locale: "ru" } });
    expect(inLocale("en")).toEqual({ where: { id: "__none__" } });
  });

  it("gives the translation of a seeded title, none for English or blank", () => {
    expect(titleTranslation({ ru: "FA пробный экзамен 1", uz: "FA sinov imtihoni 1" }, "uz")).toBe(
      "FA sinov imtihoni 1",
    );
    expect(titleTranslation(null, "ru")).toBeNull();
    expect(titleTranslation({ ru: "" }, "ru")).toBeNull();
    expect(titleTranslation({ ru: "FA" }, "en")).toBeNull();
  });

  it("pairs notes with translations and drops a translation equal to the English", () => {
    expect(pairNotes(["A", "B"], ["А", "B"])).toEqual([
      { text: "A", translation: "А" },
      { text: "B", translation: null },
    ]);
    expect(pairNotes(["A"], null)).toEqual([{ text: "A", translation: null }]);
    expect(translationOf("x", undefined)).toBeNull();
    expect(translationOf("x", "x")).toBeNull();
    expect(translationOf("x", "икс")).toBe("икс");
  });
});
