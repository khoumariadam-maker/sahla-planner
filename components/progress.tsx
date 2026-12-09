"use client";

import { motion } from "framer-motion";
import { settle } from "@/lib/motion";

/** Thin progress line that springs to its value (on open, and again whenever the value changes). */
export function ProgressLine({ percent, color = "#0A0A0A", className = "" }: { percent: number; color?: string; className?: string }) {
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div className={`h-1 w-full overflow-hidden rounded-full bg-black/[.06] ${className}`} role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className="h-full w-full origin-left rounded-full" style={{ background: color }}
        initial={{ scaleX: 0 }} animate={{ scaleX: p / 100 }} transition={{ ...settle, delay: 0.1 }} />
    </div>
  );
}
