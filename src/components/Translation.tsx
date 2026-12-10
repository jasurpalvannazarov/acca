import { Markdown } from "@/components/Markdown";
import { cn } from "@/lib/utils";

type Props = { text: string | null | undefined; className?: string };

/**
 * FEAT-11: the translation of an English study text in the interface language, shown right under it, smaller and
 * muted, so the English (the language of the real exam) stays the main text. Renders nothing without a translation.
 */
export function Translation({ text, className }: Props): React.JSX.Element | null {
  if (!text) return null;
  return (
    <span className={cn("mt-0.5 block whitespace-pre-line text-sm font-normal text-muted-foreground", className)}>
      {text}
    </span>
  );
}

/** The translation of a long markdown text (a case scenario, a model answer), set apart under the English one. */
export function MarkdownTranslation({ source }: { source: string | null | undefined }): React.JSX.Element | null {
  if (!source) return null;
  return (
    <div className="mt-4 border-t border-border pt-4 text-muted-foreground">
      <Markdown source={source} />
    </div>
  );
}
