/**
 * FEAT-11: seeded study content is shown in English (the language of the real ACCA exam) with its translation in the
 * interface language underneath. Every read selects the translation rows of the current locale; English has none,
 * so in English only the original text appears.
 */

export type ContentText = {
  prompt: string;
  options: { id: string; text: string }[];
  case: { title: string; scenario: string } | null;
};

/** An English text with its translation in the interface language (null when English or not translated). */
export type Bilingual = { text: string; translation: string | null };

/** Where clause for translation rows of one locale (English rows do not exist). */
export const inLocale = (locale: string): { where: { locale: "ru" | "uz" } } | { where: { id: string } } =>
  locale === "ru" || locale === "uz" ? { where: { locale } } : { where: { id: "__none__" } };

type TranslatableQuestion = {
  prompt: string;
  translations: { prompt: string }[];
  options: { id: string; text: string; translations: { text: string }[] }[];
  case: { title: string; scenario: string; translations: { title: string; scenario: string }[] } | null;
};

/** The question in English, plus its translation (same shape) when one exists for the interface language. */
export function localizeQuestion(q: TranslatableQuestion): ContentText & { translation: ContentText | null } {
  const english: ContentText = {
    prompt: q.prompt,
    options: q.options.map((o) => ({ id: o.id, text: o.text })),
    case: q.case ? { title: q.case.title, scenario: q.case.scenario } : null,
  };
  if (q.translations.length === 0) return { ...english, translation: null };
  return {
    ...english,
    translation: {
      prompt: q.translations[0]?.prompt ?? q.prompt,
      options: q.options.map((o) => ({ id: o.id, text: o.translations[0]?.text ?? o.text })),
      case: q.case
        ? {
            title: q.case.translations[0]?.title ?? q.case.title,
            scenario: q.case.translations[0]?.scenario ?? q.case.scenario,
          }
        : null,
    },
  };
}

/** The translation of a seeded title (`titleI18n` = { ru, uz }) in the interface language, else null. */
export function titleTranslation(titleI18n: unknown, locale: string): string | null {
  if (typeof titleI18n !== "object" || titleI18n === null) return null;
  const value = (titleI18n as Record<string, unknown>)[locale];
  return typeof value === "string" && value.trim() ? value : null;
}

/** Pairs English notes with their translations by position (both lists come from the same selection). */
export function pairNotes(english: string[], translated: string[] | null): Bilingual[] {
  return english.map((text, i) => {
    const translation = translated?.[i] ?? null;
    return { text, translation: translation && translation !== text ? translation : null };
  });
}

/** A translated text only when it differs from the English one. */
export function translationOf(english: string | null, translated: string | null | undefined): string | null {
  return translated && translated !== english ? translated : null;
}

/** The translation of one option of a question (by id), null when there is none or it equals the English. */
export function optionTranslation(translation: ContentText | null, id: string, english: string): string | null {
  return translationOf(english, translation?.options.find((o) => o.id === id)?.text);
}
