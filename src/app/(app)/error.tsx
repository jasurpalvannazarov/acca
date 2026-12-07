"use client";

import { RouteError } from "@/components/layout/RouteError";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }): React.JSX.Element {
  return <RouteError reset={reset} />;
}
