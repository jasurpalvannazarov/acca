import { LightbulbIcon } from "lucide-react";
import { Original, Translation } from "@/components/Translation";
import type { Bilingual } from "@/lib/content-locale";

type Props = { title: string; notes: Bilingual[] };

/** "Why your answer is wrong" — the notes for the chosen wrong options or a typical wrong number (FEAT-10). */
export function MistakeNotes({ title, notes }: Props): React.JSX.Element | null {
  if (notes.length === 0) return null;
  return (
    <div className="flex gap-2">
      <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div>
        <p className="font-medium">{title}</p>
        <ul className="list-disc space-y-1 pl-5">
          {notes.map((note) => (
            <li key={note.text}>
              <Original text={note.text} translated={note.translation} />
              <Translation text={note.translation} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
