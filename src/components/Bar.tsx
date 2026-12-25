import { cn } from "@/lib/utils";

/** A single magnitude on a 0-100 track. The number is always printed beside it. */
export const Bar = ({ value, className }: { value: number; className?: string }) => (
  <div aria-hidden className="h-2 w-full overflow-hidden rounded-full bg-secondary">
    <div className={cn("bar-fill h-full rounded-full bg-primary", className)} style={{ width: `${value}%` }} />
  </div>
);
