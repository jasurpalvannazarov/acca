"use client";

// Client component: opens an AlertDialog and runs the delete action on confirm.
import { Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type Props = {
  /** Accessible name of the icon button, e.g. "Delete “FA”". */
  label: string;
  title: string;
  description: string;
  /** Runs the delete; resolves true when it succeeded (the dialog then closes). */
  onConfirm: () => Promise<boolean>;
};

export function ConfirmDeleteButton({ label, title, description, onConfirm }: Props): React.JSX.Element {
  const t = useTranslations("courses");
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm(event: React.MouseEvent): void {
    event.preventDefault();
    startTransition(async () => {
      if (await onConfirm()) setOpen(false);
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" size="icon" className="size-11 text-destructive" aria-label={label}>
          <Trash2Icon aria-hidden="true" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11" disabled={pending}>
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            className="h-11 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={pending}
            onClick={confirm}
          >
            {pending ? t("deleting") : t("delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
