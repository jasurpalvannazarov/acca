"use client";

// Client component: keeps the chosen file, shows the server preview, then confirms the import.
import { DownloadIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { confirmImportAction, previewImportAction } from "@/features/practice/actions";
import { editableTypes, type ImportPreview } from "@/features/practice/schema";

export function ImportForm({ moduleId, backHref }: { moduleId: string; backHref: string }): React.JSX.Element {
  const t = useTranslations("practice");
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function formData(): FormData | null {
    if (!file) return null;
    const data = new FormData();
    data.set("moduleId", moduleId);
    data.set("file", file);
    return data;
  }

  function check(): void {
    const data = formData();
    if (!data) return;
    setError(null);
    setPreview(null);
    startTransition(async () => {
      const result = await previewImportAction(data);
      if (!result.success || !result.data) setError(t(`errors.${result.error ?? "generic"}`));
      else setPreview(result.data);
    });
  }

  function save(): void {
    const data = formData();
    if (!data) return;
    startTransition(async () => {
      const result = await confirmImportAction(data);
      if (!result.success || !result.data) {
        setError(t(`errors.${result.error ?? "generic"}`));
        return;
      }
      toast.success(t("imported", { count: result.data.count }));
      router.push(backHref);
      router.refresh();
    });
  }

  const typeLabel = (type: string): string => {
    const known = editableTypes.find((candidate) => candidate === type);
    return known ? t(`types.${known}`) : type || "—";
  };

  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-prose text-muted-foreground">{t("importIntro")}</p>
      <Button asChild variant="outline" className="h-11 self-start px-4">
        <a href="/api/questions/import-template" download>
          <DownloadIcon aria-hidden="true" />
          {t("template")}
        </a>
      </Button>
      <div className="flex flex-wrap items-end gap-3">
        <Field className="max-w-md">
          <FieldLabel htmlFor="import-file">{t("fileLabel")}</FieldLabel>
          <Input
            id="import-file"
            type="file"
            accept=".xlsx,.csv"
            className="h-11 text-base"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setPreview(null);
              setError(null);
            }}
          />
        </Field>
        <Button
          type="button"
          variant={preview ? "outline" : "default"}
          className="h-11 px-5"
          disabled={!file || pending}
          onClick={check}
        >
          {t("preview")}
        </Button>
      </div>
      {error ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {preview ? (
        <section className="flex flex-col gap-4" aria-live="polite">
          <p className="font-medium">{t("rowsSummary", { valid: preview.validCount, errors: preview.errorCount })}</p>
          {preview.errorCount > 0 ? (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{t("hasErrors")}</AlertDescription>
            </Alert>
          ) : null}
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">{t("colRow")}</TableHead>
                  <TableHead>{t("colType")}</TableHead>
                  <TableHead className="min-w-64">{t("colPrompt")}</TableHead>
                  <TableHead className="min-w-56">{t("colStatus")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {preview.rows.map((row) => (
                  <TableRow key={row.row} className={row.errors.length > 0 ? "bg-destructive/5" : undefined}>
                    <TableCell className="tabular-nums">{row.row}</TableCell>
                    <TableCell className="whitespace-nowrap">{typeLabel(row.type)}</TableCell>
                    <TableCell className="whitespace-normal">{row.prompt}</TableCell>
                    <TableCell className="whitespace-normal">
                      {row.errors.length === 0 ? (
                        <Badge variant="secondary">{t("ok")}</Badge>
                      ) : (
                        <ul className="flex flex-col gap-1 text-sm text-destructive">
                          {row.errors.map((key) => (
                            <li key={key}>{t.has(`validation.${key}`) ? t(`validation.${key}`) : key}</li>
                          ))}
                        </ul>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Button
            type="button"
            className="h-11 self-start px-5"
            disabled={preview.errorCount > 0 || pending}
            onClick={save}
          >
            {pending ? t("importing") : t("confirm", { count: preview.validCount })}
          </Button>
        </section>
      ) : null}
    </div>
  );
}
