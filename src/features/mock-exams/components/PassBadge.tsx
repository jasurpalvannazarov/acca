import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Props = { passed: boolean; passLabel: string; failLabel: string; className?: string };

/** Pass is a state, so it uses the success token, never the accent (ui.md §1, BUG-04-a). */
export function PassBadge({ passed, passLabel, failLabel, className }: Props): React.JSX.Element {
  return (
    <Badge
      variant={passed ? "default" : "destructive"}
      className={cn(passed ? "bg-success text-background" : null, className)}
    >
      {passed ? passLabel : failLabel}
    </Badge>
  );
}
