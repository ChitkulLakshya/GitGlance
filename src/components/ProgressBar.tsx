import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

interface ProgressBarProps {
  value: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  color?: "primary" | "accent" | "blue" | "orange" | "yellow";
  showValue?: boolean;
  label?: string;
  className?: string;
}

export const ProgressBar = ({
  value,
  max = 100,
  size = "md",
  color = "primary",
  showValue = false,
  label,
  className,
}: ProgressBarProps) => {
  const [animatedWidth, setAnimatedWidth] = useState(0);
  const percentage = Math.min((value / max) * 100, 100);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedWidth(percentage);
    }, 100);
    return () => clearTimeout(timer);
  }, [percentage]);

  const sizeClasses = {
    sm: "h-1.5",
    md: "h-2.5",
    lg: "h-4",
  };

  const colorClasses = {
    primary: "bg-gradient-to-r from-teal to-primary",
    accent: "bg-gradient-to-r from-green to-accent",
    blue: "bg-gradient-to-r from-blue to-primary",
    orange: "bg-gradient-to-r from-orange to-yellow",
    yellow: "bg-gradient-to-r from-yellow to-orange",
  };

  return (
    <div className={cn("w-full", className)}>
      {(label || showValue) && (
        <div className="flex justify-between items-center mb-1.5">
          {label && (
            <span className="text-sm text-muted-foreground">{label}</span>
          )}
          {showValue && (
            <span className="text-sm font-medium text-foreground">
              {value}/{max}
            </span>
          )}
        </div>
      )}
      <div
        className={cn(
          "w-full rounded-full bg-secondary/50 overflow-hidden",
          sizeClasses[size]
        )}
      >
        <div
          className={cn(
            "h-full rounded-full transition-all duration-700 ease-out",
            colorClasses[color]
          )}
          style={{ width: `${animatedWidth}%` }}
        />
      </div>
    </div>
  );
};
