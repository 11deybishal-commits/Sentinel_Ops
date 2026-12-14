"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Optical acid-lime glass cascade anchored strictly in the right half of the
 * hero container so left-aligned typography always sits on clean white space.
 */
export function LimeGlassCascade({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "pointer-events-none select-none overflow-hidden",
        className
      )}
      style={{
        maskImage: "linear-gradient(to right, transparent 0%, transparent 28%, black 56%, black 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, transparent 28%, black 56%, black 100%)",
      }}
      aria-hidden="true"
    >
      <motion.svg
        viewBox="0 0 640 720"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
        preserveAspectRatio="xMaxYMid slice"
        initial={{ opacity: 0, x: 18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      >
        <defs>
          <radialGradient id="limeGlow" cx="78%" cy="54%" r="52%">
            <stop offset="0%" stopColor="#8AE60A" stopOpacity="0.22" />
            <stop offset="56%" stopColor="#C8F582" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="discFaceA" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E1FAB8" stopOpacity="0.9" />
            <stop offset="48%" stopColor="#84DF08" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#4F9600" stopOpacity="0.9" />
          </linearGradient>

          <linearGradient id="discFaceB" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#ECFDCE" stopOpacity="0.86" />
            <stop offset="45%" stopColor="#7AD600" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#3B7400" stopOpacity="0.86" />
          </linearGradient>

          <linearGradient id="discEdge" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2F6100" stopOpacity="0.82" />
            <stop offset="35%" stopColor="#7BD800" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#D9F8A4" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#478700" stopOpacity="0.82" />
          </linearGradient>

          <linearGradient id="specular" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <filter id="softShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="12" />
            <feOffset dx="6" dy="14" result="offset" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.16" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="640" height="720" fill="url(#limeGlow)" />

        <motion.g
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <g transform="translate(560 40) rotate(-18)" filter="url(#softShadow)">
            <ellipse cx="0" cy="14" rx="102" ry="32" fill="url(#discEdge)" />
            <ellipse cx="0" cy="0" rx="102" ry="32" fill="url(#discFaceB)" stroke="#B6EE5E" strokeWidth="1.4" />
            <ellipse cx="-14" cy="-6" rx="64" ry="12" fill="url(#specular)" />
          </g>

          <g transform="translate(515 162) rotate(36)" filter="url(#softShadow)">
            <ellipse cx="0" cy="15" rx="88" ry="40" fill="url(#discEdge)" />
            <ellipse cx="0" cy="0" rx="88" ry="40" fill="url(#discFaceA)" stroke="#CFF68E" strokeWidth="1.4" />
            <ellipse cx="-10" cy="-9" rx="56" ry="16" fill="url(#specular)" />
          </g>
        </motion.g>

        <motion.g
          animate={{ y: [0, 9, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        >
          <g transform="translate(468 258) rotate(48)" filter="url(#softShadow)">
            <ellipse cx="0" cy="11" rx="76" ry="27" fill="url(#discEdge)" />
            <ellipse cx="0" cy="0" rx="76" ry="27" fill="url(#discFaceB)" stroke="#C6F377" strokeWidth="1.3" />
            <ellipse cx="0" cy="-5" rx="48" ry="9" fill="url(#specular)" />
          </g>

          <g transform="translate(476 410) rotate(6)" filter="url(#softShadow)">
            <ellipse cx="0" cy="18" rx="106" ry="88" fill="#468300" fillOpacity="0.18" />
            <ellipse cx="0" cy="13" rx="102" ry="82" fill="url(#discEdge)" fillOpacity="0.88" />
            <ellipse cx="0" cy="0" rx="102" ry="82" fill="url(#discFaceA)" stroke="#D6F89E" strokeWidth="1.6" />
            <ellipse cx="0" cy="0" rx="80" ry="63" fill="none" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="1.1" />
            <ellipse cx="-16" cy="-22" rx="60" ry="30" fill="url(#specular)" />
          </g>

          <g transform="translate(448 360) rotate(-14)" filter="url(#softShadow)">
            <ellipse cx="0" cy="10" rx="80" ry="56" fill="url(#discEdge)" fillOpacity="0.68" />
            <ellipse cx="0" cy="0" rx="80" ry="56" fill="url(#discFaceB)" fillOpacity="0.58" stroke="#E0FBAD" strokeWidth="1.4" />
            <ellipse cx="-14" cy="-16" rx="48" ry="18" fill="url(#specular)" />
          </g>
        </motion.g>

        <motion.g
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 8.2, repeat: Infinity, ease: "easeInOut" }}
        >
          <g transform="translate(392 548) rotate(42)" filter="url(#softShadow)">
            <ellipse cx="0" cy="12" rx="84" ry="36" fill="url(#discEdge)" />
            <ellipse cx="0" cy="0" rx="84" ry="36" fill="url(#discFaceB)" stroke="#C7F379" strokeWidth="1.4" />
            <ellipse cx="-12" cy="-8" rx="50" ry="13" fill="url(#specular)" />
          </g>

          <g transform="translate(342 668) rotate(22)" filter="url(#softShadow)">
            <ellipse cx="0" cy="12" rx="76" ry="44" fill="url(#discEdge)" />
            <ellipse cx="0" cy="0" rx="76" ry="44" fill="url(#discFaceA)" stroke="#E3FBB6" strokeWidth="1.4" />
            <ellipse cx="-10" cy="-12" rx="46" ry="15" fill="url(#specular)" />
          </g>
        </motion.g>

        <circle cx="476" cy="410" r="134" stroke="#7DD900" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="3 5" />
        <circle cx="476" cy="410" r="176" stroke="#0C0E0D" strokeOpacity="0.06" strokeWidth="1" />
      </motion.svg>
    </div>
  );
}
