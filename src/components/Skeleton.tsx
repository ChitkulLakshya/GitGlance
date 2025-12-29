import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
  variant?: "default" | "circular" | "text";
}

export const Skeleton = ({ className, variant = "default" }: SkeletonProps) => {
  return (
    <div
      className={cn(
        "animate-pulse bg-secondary/40 rounded-lg",
        variant === "circular" && "rounded-full",
        variant === "text" && "h-4 rounded",
        className
      )}
    />
  );
};

export const CardSkeleton = () => (
  <div className="glass-card rounded-2xl p-6 space-y-4">
    <div className="flex items-center gap-4">
      <Skeleton className="h-12 w-12" variant="circular" />
      <div className="space-y-2 flex-1">
        <Skeleton className="h-4 w-2/3" variant="text" />
        <Skeleton className="h-3 w-1/2" variant="text" />
      </div>
    </div>
    <Skeleton className="h-24 w-full" />
    <div className="flex gap-2">
      <Skeleton className="h-6 w-16" />
      <Skeleton className="h-6 w-20" />
      <Skeleton className="h-6 w-14" />
    </div>
  </div>
);

export const OverviewSkeleton = () => (
  <div className="glass-card rounded-3xl p-8 flex flex-col items-center justify-center space-y-6">
    <Skeleton className="h-48 w-48" variant="circular" />
    <div className="space-y-2 text-center w-full max-w-xs">
      <Skeleton className="h-6 w-3/4 mx-auto" variant="text" />
      <Skeleton className="h-4 w-full" variant="text" />
    </div>
  </div>
);
