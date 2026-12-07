import { Skeleton } from "@/components/ui/skeleton";

export default function Loading(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-4 p-8" aria-busy="true">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-5 w-80" />
    </div>
  );
}
