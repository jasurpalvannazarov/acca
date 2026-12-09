/**
 * FEAT-11: seeded study content in the interface language. Every read selects the translation rows of the current
 * locale (English has none, so it falls back to the stored English text). The English original is kept alongside so
 * the screen can offer an "EN" toggle — the real ACCA exam is in English.
 */

export type ContentText = {
  prompt: string;
  options: { id: string; text: string }[];
  case: { title: string; scenario: string } | null;
};

/** Where clause for translation rows of one locale (English rows do not exist). */
export const inLocale = (locale: string): { where: { locale: "ru" | "uz" } } | { where: { id: string } } =>
  locale === "ru" || locale === "uz" ? { where: { locale } } : { where: { id: "__none__" } };

type TranslatableQuestion = {
  prompt: string;
  translations: { prompt: string }[];
  options: { id: string; text: string; translations: { text: string }[] }[];
  case: { title: string; scenario: string; translations: { title: string; scenario: string }[] } | null;
};

/** The question in the interface language, plus the English original when a translation was used. */
export function localizeQuestion(q: TranslatableQuestion): ContentText & { original: ContentText | null } {
  const english: ContentText = {
    prompt: q.prompt,
    options: q.options.map((o) => ({ id: o.id, text: o.text })),
    case: q.case ? { title: q.case.title, scenario: q.case.scenario } : null,
  };
  const translated = q.translations.length > 0;
  return {
    prompt: q.translations[0]?.prompt ?? q.prompt,
    options: q.options.map((o) => ({ id: o.id, text: o.translations[0]?.text ?? o.text })),
    case: q.case
      ? {
          title: q.case.translations[0]?.title ?? q.case.title,
          scenario: q.case.translations[0]?.scenario ?? q.case.scenario,
        }
      : null,
    original: translated ? english : null,
  };
}

/** A seeded title in the interface language (`titleI18n` = { ru, uz }), else the stored English title. */
export function localTitle(title: string, titleI18n: unknown, locale: string): string {
  if (typeof titleI18n !== "object" || titleI18n === null) return title;
  const value = (titleI18n as Record<string, unknown>)[locale];
  return typeof value === "string" && value.trim() ? value : title;
}
