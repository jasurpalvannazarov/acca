"use client";

// Client component: signs out through the Better Auth browser client, then leaves the app.
import { LogOutIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function SignOutButton(): React.JSX.Element {
  const t = useTranslations("header");
  const te = useTranslations("errors");
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut(): Promise<void> {
    setPending(true);
    const { error } = await authClient.signOut();
    if (error) {
      setPending(false);
      toast.error(te("generic"));
      return;
    }
    router.replace("/sign-in");
    router.refresh();
  }

  return (
    <Button type="button" variant="outline" className="h-11" disabled={pending} onClick={signOut}>
      <LogOutIcon aria-hidden="true" />
      {/* Icon-only on phones so the header stays on one line; the name stays for screen readers. */}
      <span className="sr-only sm:not-sr-only">{pending ? t("signingOut") : t("signOut")}</span>
    </Button>
  );
}
