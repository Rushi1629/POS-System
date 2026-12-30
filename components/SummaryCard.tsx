import { cn } from "@/lib/utils";
import React from "react";

const SummaryCard = ({
  icon,
  label,
  value,
  tint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tint: string;
}) => {
  return (
    <div className="min-h-24 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-lg",
            tint,
          )}
        >
          {icon}
        </span>
        <p className="min-w-0 break-words text-[11px] font-semibold uppercase leading-tight tracking-wider text-muted-foreground">
          {label}
        </p>
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
};

export default SummaryCard;
