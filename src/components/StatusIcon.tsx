import { Check, Minus, TriangleAlert, X } from "lucide-react";
import type { CheckStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

const STATUS = {
  pass: { Icon: Check, label: "Passed", tone: "bg-emerald-100 text-emerald-800" },
  partial: { Icon: TriangleAlert, label: "Partly", tone: "bg-amber-100 text-amber-800" },
  fail: { Icon: X, label: "Failed", tone: "bg-red-100 text-red-700" },
  na: { Icon: Minus, label: "Not scored", tone: "bg-slate-100 text-slate-600" },
};

export const StatusIcon = ({ status }: { status: CheckStatus }) => {
  const { Icon, label, tone } = STATUS[status];
  return (
    <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full", tone)}>
      <Icon aria-hidden className="h-3.5 w-3.5" strokeWidth={3} />
      <span className="sr-only">{label}:</span>
    </span>
  );
};
