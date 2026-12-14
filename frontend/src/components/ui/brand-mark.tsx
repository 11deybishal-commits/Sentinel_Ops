import React from "react";
import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  size = 24,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-label="SentinelOps logo"
    >
      <rect width="28" height="28" rx="2" fill="#7DD900" />
      <path
        d="M7 8.5H16.5L13.5 12H10.5L17.5 19.5H11.5L7 14.7V8.5Z"
        fill="#0A0B0A"
      />
      <path
        d="M21 19.5H14.5L17.5 16H21V19.5Z"
        fill="#0A0B0A"
      />
      <rect x="18" y="8.5" width="3" height="5" fill="#0A0B0A" />
    </svg>
  );
}
