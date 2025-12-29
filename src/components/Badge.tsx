import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  variant?: "default" | "primary" | "accent" | "outline";
  size?: "sm" | "md";
  className?: string;
}

export const Badge = ({
  children,
  variant = "default",
  size = "sm",
  className,
}: BadgeProps) => {
  const variantClasses = {
    default: "bg-secondary/60 text-secondary-foreground",
    primary: "bg-primary/20 text-primary border border-primary/30",
    accent: "bg-accent/20 text-accent border border-accent/30",
    outline: "bg-transparent border border-border text-muted-foreground",
  };

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-3 py-1 text-sm",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-medium",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
    >
      {children}
    </span>
  );
};
