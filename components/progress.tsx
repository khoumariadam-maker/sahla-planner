"use client";

import { motion, useReducedMotion } from "framer-motion";
import { settle } from "@/lib/motion";

const clamp = (n: number) => Math.max(0, Math.min(100, n));

export function ProgressLine({ percent, color = "#0A0A0A", className = "" }: { percent: number; color?: string; className?: string }) {
  const p = clamp(percent);
  return (
    <div className={`h-1 w-full overflow-hidden rounded-full bg-black/[.06] ${className}`} role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className="h-full w-full origin-left rounded-full" style={{ background: color }}
        initial={false} animate={{ scaleX: p / 100 }} transition={settle} />
    </div>
  );
}

/** Each semicircle rotates into a fixed half of the track. No path or size animation. */
export function ProgressRing({ percent, size = 56, stroke = 6, color = "#0A0A0A", track = "#F0F0F0", children }: {
  percent: number; size?: number; stroke?: number; color?: string; track?: string; children?: React.ReactNode;
}) {
  const p = clamp(percent);
  const reduce = useReducedMotion();
  return (
    <span className="relative inline-grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size }}>
      <span aria-hidden className="absolute inset-0 rounded-full" style={{ border: `${stroke}px solid ${track}` }} />
      {[0, 1].map(half => (
        <span key={half} aria-hidden className="absolute inset-0" style={{ clipPath: half ? "inset(0 50% 0 0)" : "inset(0 0 0 50%)" }}>
          <motion.span className="absolute inset-0 rounded-full" initial={false}
            style={{ border: `${stroke}px solid ${color}`, clipPath: half ? "inset(0 0 0 50%)" : "inset(0 50% 0 0)" }}
            animate={{ rotate: Math.min(180, Math.max(0, (p - half * 50) * 3.6)) }}
            transition={reduce ? { type: false } : settle} />
        </span>
      ))}
      <span className="relative inline-flex items-center justify-center text-xs font-semibold tabular-nums">{children ?? `${Math.round(p)}%`}</span>
    </span>
  );
}
