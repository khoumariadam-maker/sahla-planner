"use client";

import { useEffect, useState, useTransition } from "react";
import { motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { bumpGoalAction } from "@/app/actions";
import { RollingNumber } from "./client";
import { settle, snap } from "@/lib/motion";

export { ProgressRing as SpringRing } from "./progress";
export function AnimatedNumber({ value, suffix = "" }: { value: number; suffix?: string }) {
  return <><RollingNumber value={value} />{suffix}</>;
}

/** Progress bar with a "where you should be" marker. */
export function PaceBar({ percent, timePercent, color }: { percent: number; timePercent: number; color: string }) {
  return (
    <div className="relative h-1.5 w-full rounded-full bg-black/[.06]">
      <motion.div className="h-full w-full origin-left rounded-full" style={{ background: color }} initial={false} animate={{ scaleX: Math.min(100, percent) / 100 }}
        transition={settle} />
      <motion.span className="absolute -top-[5px] h-4 w-[2px] rounded-full bg-ink" style={{ left: `calc(${Math.min(100, timePercent)}% - 1px)` }}
        title={`Time passed: ${timePercent}%`} />
    </div>
  );
}

/** − / + buttons for goals updated by hand. */
export function GoalStepper({ id, value, target, unit, step = 1 }: { id: string; value: number; target: number; unit: string; step?: number }) {
  const [v, setV] = useState(value);
  const [, start] = useTransition();
  useEffect(() => setV(value), [value]);
  const bump = (d: number) => {
    const nv = Math.max(0, Math.round((v + d) * 100) / 100);
    setV(nv);
    start(() => bumpGoalAction(id, d));
  };
  return (
    <div className="flex items-center gap-1">
      <motion.button transition={snap} type="button" onClick={() => bump(-step)} className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-neutral-600 hover:bg-mist hover:text-ink" aria-label="Decrease"><Minus className="h-3.5 w-3.5" /></motion.button>
      <span className="min-w-[64px] text-center text-sm font-semibold"><AnimatedNumber value={v} /> <span className="font-normal text-muted">/ {target}{unit ? ` ${unit}` : ""}</span></span>
      <motion.button transition={snap} type="button" onClick={() => bump(step)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-white hover:bg-neutral-800" aria-label="Increase"><Plus className="h-3.5 w-3.5" /></motion.button>
    </div>
  );
}
