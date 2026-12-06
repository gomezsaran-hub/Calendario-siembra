"use client";

import { motion } from "framer-motion";
import { useId } from "react";

const sizes = {
  small: "size-12",
  medium: "size-20",
  large: "size-32",
} as const;

interface MoonPhaseProps {
  phase: number;
  label: string;
  size?: keyof typeof sizes;
  className?: string;
}

export function MoonPhase({
  phase,
  label,
  size = "medium",
  className,
}: MoonPhaseProps) {
  const gradientId = `moon-surface-${useId().replace(/:/g, "")}`;
  const normalizedPhase = ((phase % 1) + 1) % 1;
  const waxing = normalizedPhase < 0.5;
  const crescent = normalizedPhase < 0.25 || normalizedPhase > 0.75;
  const outerSweep = waxing ? 1 : 0;
  const innerSweep = crescent ? (waxing ? 0 : 1) : outerSweep;
  const terminatorRadius = Math.abs(Math.cos(normalizedPhase * Math.PI * 2)) * 40;
  const litPath =
    normalizedPhase < 0.005 || normalizedPhase > 0.995
      ? ""
      : normalizedPhase > 0.495 && normalizedPhase < 0.505
        ? "M50 10 A40 40 0 1 1 49.99 10 Z"
        : `M50 10 A40 40 0 0 ${outerSweep} 50 90 A${terminatorRadius} 40 0 0 ${innerSweep} 50 10 Z`;

  return (
    <motion.svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={label}
      className={`${sizes[size]} shrink-0 drop-shadow-[0_0_24px_rgba(255,249,216,.22)] ${className ?? ""}`}
      animate={{ rotate: [0, 3, 0] }}
      transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
    >
      <defs>
        <radialGradient id={gradientId} cx="35%" cy="32%">
          <stop offset="0%" stopColor="#fffde8" />
          <stop offset="100%" stopColor="#d7d9e8" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="40" fill="#536176" />
      {litPath && <path d={litPath} fill={`url(#${gradientId})`} />}
      <circle
        cx="50"
        cy="50"
        r="40"
        fill="none"
        stroke="rgba(255,255,255,.25)"
        strokeWidth="1.5"
      />
    </motion.svg>
  );
}
