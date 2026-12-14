import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRelativeTime(isoString: string): string {
  if (!isoString) return "—";
  const date = new Date(isoString);
  const now = new Date();
  const diffSec = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

  if (diffSec < 45) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatShortDate(isoString: string): string {
  if (!isoString) return "—";
  const date = new Date(isoString);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function splitNumberParts(value: number, decimals = 2): { whole: string; frac: string } {
  const fixed = value.toFixed(decimals);
  const [whole, frac] = fixed.split(".");
  return { whole, frac: frac ? `.${frac}` : "" };
}

export function shortIncidentId(id: string): string {
  return `INC-${id.slice(0, 6).toUpperCase()}`;
}

export const SERVICE_OPTIONS = [
  "edge-gateway",
  "payments-api",
  "auth-gateway",
  "postgres-primary",
  "redis-session",
  "billing-worker",
  "search-cluster",
  "notification-svc",
] as const;
