import { cn } from "@/lib/utils";

type Props = { name: string; size?: "md" | "lg" };

/** The app's mark and name ("ACCA balans"); one place for the sidebar and the auth panel. */
export function BrandMark({ name, size = "md" }: Props): React.JSX.Element {
  const [first, ...rest] = name.split(" ");
  return (
    <span className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid size-8 place-items-center rounded-md bg-sidebar-primary font-bold text-sidebar-primary-foreground"
      >
        {name.charAt(0).toUpperCase()}
      </span>
      <span
        className={cn("font-bold tracking-tight text-sidebar-accent-foreground", size === "lg" ? "text-xl" : "text-lg")}
      >
        {first}
        {rest.length > 0 ? <span className="font-medium text-sidebar-foreground"> {rest.join(" ")}</span> : null}
      </span>
    </span>
  );
}
