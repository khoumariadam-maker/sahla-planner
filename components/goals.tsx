"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { animate, motion, useInView } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { bumpGoalAction } from "@/app/actions";
import { celebrate } from "./confetti";
import { EASE_OUT, settle, snap } from "@/lib/motion";

/** Ring that springs to its value when it scrolls into view. */
export function SpringRing({ percent, color = "#0A0A0A", size = 84, stroke = 9, children }: { percent: number; color?: string; size?: number; stroke?: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F0F0F0" strokeWidth={stroke} />
        {percent > 0 && (
          <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: inView ? percent / 100 : 0 }}
            transition={{ ...settle, delay: 0.1 }} />
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

/** Number that animates between values. */
export function AnimatedNumber({ value, suffix = "" }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  useEffect(() => {
    const c = animate(prev.current, value, {
      duration: 0.7, ease: EASE_OUT,
      onUpdate: (v) => { if (ref.current) ref.current.textContent = `${Math.round(v * 10) / 10}${suffix}`; },
    });
    prev.current = value;
    return () => c.stop();
  }, [value, suffix]);
  return <span ref={ref} className="tabular-nums">{value}{suffix}</span>;
}

/** Progress bar with a "where you should be" marker. */
export function PaceBar({ percent, timePercent, color }: { percent: number; timePercent: number; color: string }) {
  return (
    <div className="relative h-1.5 w-full rounded-full bg-black/[.06]">
      <motion.div className="h-full w-full origin-left rounded-full" style={{ background: color }} initial={{ scaleX: 0 }} whileInView={{ scaleX: Math.min(100, percent) / 100 }} viewport={{ once: true }}
        transition={settle} />
      <motion.span className="absolute -top-[5px] h-4 w-[2px] rounded-full bg-ink" style={{ left: `calc(${Math.min(100, timePercent)}% - 1px)` }}
        initial={{ opacity: 0, scaleY: 0.4 }} whileInView={{ opacity: 1, scaleY: 1 }} viewport={{ once: true }} transition={{ ...snap, delay: 0.35 }} title={`Time passed: ${timePercent}%`} />
    </div>
  );
}

/** − / + buttons for goals updated by hand. Confetti the first time it reaches 100%. */
export function GoalStepper({ id, value, target, unit, step = 1 }: { id: string; value: number; target: number; unit: string; step?: number }) {
  const [v, setV] = useState(value);
  const [, start] = useTransition();
  useEffect(() => setV(value), [value]);
  const bump = (d: number, e: React.MouseEvent) => {
    const nv = Math.max(0, Math.round((v + d) * 100) / 100);
    if (v < target && nv >= target) {
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      celebrate({ x: r.left, y: r.top });
    }
    setV(nv);
    start(() => bumpGoalAction(id, d));
  };
  return (
    <div className="flex items-center gap-1.5">
      <motion.button whileTap={{ scale: 0.88 }} transition={snap} type="button" onClick={(e) => bump(-step, e)} className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-neutral-600 transition-colors hover:bg-mist hover:text-ink" aria-label="Decrease"><Minus className="h-3.5 w-3.5" /></motion.button>
      <span className="min-w-[64px] text-center text-sm font-semibold"><AnimatedNumber value={v} /> <span className="font-normal text-muted">/ {target}{unit ? ` ${unit}` : ""}</span></span>
      <motion.button whileTap={{ scale: 0.88 }} transition={snap} type="button" onClick={(e) => bump(step, e)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-white transition-colors hover:bg-neutral-800" aria-label="Increase"><Plus className="h-3.5 w-3.5" /></motion.button>
    </div>
  );
}

/** Fires confetti once per achieved goal (remembered in this browser). */
export function CelebrateOnce({ id, when }: { id: string; when: boolean }) {
  useEffect(() => {
    if (!when) return;
    try {
      const k = "sp_celebrated";
      const seen: string[] = JSON.parse(localStorage.getItem(k) ?? "[]");
      if (seen.includes(id)) return;
      localStorage.setItem(k, JSON.stringify([...seen, id]));
      setTimeout(() => celebrate(), 400);
    } catch { /* ignore */ }
  }, [id, when]);
  return null;
}
