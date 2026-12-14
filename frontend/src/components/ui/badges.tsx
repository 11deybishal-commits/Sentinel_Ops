import React from "react";
import { cn } from "@/lib/utils";
import type { IncidentSeverity, IncidentStatus } from "@/lib/types";

export function SeverityBadge({
  severity,
  className,
}: {
  severity: IncidentSeverity | string;
  className?: string;
}) {
  const s = severity.toLowerCase();
  const styles =
    s === "critical"
      ? "bg-sev-critical-bg text-sev-critical border-sev-critical-line"
      : s === "high"
      ? "bg-sev-high-bg text-sev-high border-sev-high-line"
      : s === "medium"
      ? "bg-sev-medium-bg text-sev-medium border-sev-medium-line"
      : "bg-sev-low-bg text-sev-low border-sev-low-line";

  const dot =
    s === "critical"
      ? "bg-sev-critical"
      : s === "high"
      ? "bg-sev-high"
      : s === "medium"
      ? "bg-ink"
      : "bg-ink-muted";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] whitespace-nowrap",
        styles,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dot)} />
      {s}
    </span>
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status: IncidentStatus | string;
  className?: string;
}) {
  const s = status.toLowerCase();
  const styles =
    s === "investigating"
      ? "bg-lime-wash text-lime-deep border-lime-mist"
      : s === "resolved"
      ? "bg-surface text-ink border-hairline-strong"
      : s === "open"
      ? "bg-canvas text-ink border-ink/25"
      : "bg-surface text-ink-muted border-hairline";

  const dot =
    s === "investigating"
      ? "bg-lime-signal animate-pulse"
      : s === "resolved"
      ? "bg-ink"
      : s === "open"
      ? "border border-sev-critical bg-canvas"
      : "bg-ink-muted";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] whitespace-nowrap",
        styles,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dot)} />
      {s}
    </span>
  );
}

export function CategoryTag({
  category,
  className,
}: {
  category: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[2px] border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.05em] text-ink-secondary whitespace-nowrap",
        className
      )}
    >
      {category}
    </span>
  );
}
