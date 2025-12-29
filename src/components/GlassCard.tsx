import { cn } from "@/lib/utils";
import { ReactNode, CSSProperties } from "react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  variant?: "default" | "dark" | "accent";
  hover?: boolean;
  style?: CSSProperties;
}

export const GlassCard = ({
  children,
  className,
  variant = "default",
  hover = false,
  style,
}: GlassCardProps) => {
  return (
    <div
      className={cn(
        "rounded-2xl transition-all duration-300",
        variant === "default" && "glass-card",
        variant === "dark" && "glass-card-dark",
        variant === "accent" && "glass-card border-primary/30",
        hover && "hover:scale-[1.02] hover:border-primary/40 cursor-pointer",
        className
      )}
      style={style}
    >
      {children}
    </div>
  );
};
