"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const SWISS_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function EditorialHeading({
  children,
  as = "h1",
  className,
  showRule = true,
}: {
  children: React.ReactNode;
  as?: "h1" | "h2";
  className?: string;
  showRule?: boolean;
}) {
  const Tag = as === "h1" ? motion.h1 : motion.h2;

  return (
    <div className="group inline-block">
      <div className="overflow-hidden">
        <Tag
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.55, ease: SWISS_EASE }}
          className={cn("heading-interactive", className)}
        >
          {children}
        </Tag>
      </div>
      {showRule && (
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.65, delay: 0.16, ease: SWISS_EASE }}
          style={{ transformOrigin: "left" }}
          className="mt-2.5 h-[2px] w-10 bg-lime-signal transition-all duration-300 group-hover:w-20"
        />
      )}
    </div>
  );
}

export function PageFade({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: SWISS_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
