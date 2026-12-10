import { useLocale } from "next-intl";
import { Markdown } from "@/components/Markdown";
import { cn } from "@/lib/utils";

type Props = { text: string | null | undefined; className?: string };

/**
 * FEAT-11: the translation of an English study text in the interface language, shown right under it, smaller and
 * muted, so the English (the language of the real exam) stays the main text. Renders nothing without a translation.
 * It carries the interface language (BUG-11-a) and starts with a space, so the English and the translation are read
 * as two phrases, not one run-on word.
 */
export function Translation({ text, className }: Props): React.JSX.Element | null {
  const locale = useLocale();
  if (!text) return null;
  return (
    <>
      {" "}
      <span
        lang={locale}
        className={cn("mt-0.5 block whitespace-pre-line text-sm font-normal text-muted-foreground", className)}
      >
        {text}
      </span>
    </>
  );
}

/** The translation of a long markdown text (a case scenario, a model answer), set apart under the English one. */
export function MarkdownTranslation({ source }: { source: string | null | undefined }): React.JSX.Element | null {
  const locale = useLocale();
  if (!source) return null;
  return (
    <div lang={locale} className="mt-4 border-t border-border pt-4 text-muted-foreground">
      <Markdown source={source} />
    </div>
  );
}

/**
 * Seeded English text that has a translation is marked `lang="en"`, so a screen reader reads it with an English voice
 * in a uz/ru interface (BUG-11-a). Text without a translation (the owner's own, or English UI) keeps the page language.
 */
export function Original({ text, translated }: { text: string; translated: unknown }): React.JSX.Element {
  return translated ? <span lang="en">{text}</span> : <>{text}</>;
}

/** The `lang` attribute for an English block (prompt, scenario) that has a translation. */
export const englishIf = (translated: unknown): "en" | undefined => (translated ? "en" : undefined);
