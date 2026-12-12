"use client";

import { useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Flame, Lock } from "lucide-react";
import { toggleCheckAction } from "@/app/actions";
import { AREA_ICONS } from "@/lib/area-style";
import { addDays, today } from "@/lib/dates";
import { EASE_OUT, settle, snap } from "@/lib/motion";
import { celebrate } from "./confetti";
import { toast } from "./toast";

export type HabitView = {
  id: string; name: string; icon: string; color: string; areaName: string; kind: "manual" | "sahla-task";
  frequency: "daily" | "weekly"; target: number; dates: string[]; streak: number; best: number; weekCount: number; weekTarget: number;
};

/**
 * Round toggle to check a habit for today. Weekly habits wear a ring that fills with the week's progress.
 * Confetti only when this check completes every habit of the day.
 */
export function HabitToggle({ h, allIds, size = "md" }: { h: HabitView; allIds?: string[]; size?: "sm" | "md" }) {
  const t = today();
  const initial = h.dates.includes(t);
  const [on, setOn] = useState(initial);
  const [, start] = useTransition();
  const [pulse, setPulse] = useState(0);
  useEffect(() => setOn(h.dates.includes(t)), [h.dates, t]);
  // the default "target" icon reads as circles-in-a-circle, so habits without a chosen icon show a tick
  const Icon = h.icon && h.icon !== "target" ? AREA_ICONS[h.icon] ?? Check : Check;
  const auto = h.kind !== "manual";
  const px = size === "sm" ? 38 : 48;
  const weekly = h.frequency === "weekly";
  const count = h.weekCount + (on === initial ? 0 : on ? 1 : -1);
  const progress = weekly ? Math.min(1, count / Math.max(1, h.weekTarget)) : 0;
  const stroke = 2.5, r = (px - stroke) / 2;
  return (
    <motion.button
      type="button"
      disabled={auto}
      aria-pressed={on}
      aria-label={`${h.name}: ${on ? "done today" : "not done today"}`}
      title={auto ? "Checked automatically when a Sahla task is done today" : weekly ? `${count}/${h.weekTarget} this week` : undefined}
      whileTap={auto ? undefined : { scale: 0.9 }}
      transition={snap}
      onClick={(e) => {
        if (auto) return;
        const next = !on;
        setOn(next);
        if (next) {
          setPulse((p) => p + 1);
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          const others = (allIds ?? []).filter((id) => id !== h.id);
          const allDone = others.every((id) => document.querySelector(`[data-habit="${id}"][aria-pressed="true"]`));
          if (allIds && allIds.length > 1 && allDone) celebrate({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
        }
        start(async () => {
          const res = await toggleCheckAction(h.id);
          if (!res.ok) { setOn(!next); toast(res.error ?? "Could not save", { error: true }); }
          else if (next) toast(`${h.name} ✓`);
        });
      }}
      data-habit={h.id}
      className="relative flex shrink-0 items-center justify-center rounded-full disabled:cursor-default"
      style={{ width: px, height: px }}
    >
      <motion.span className="absolute inset-[3px] rounded-full" initial={false}
        animate={{ backgroundColor: on ? h.color : "rgba(245,245,245,1)", scale: on ? 1 : 0.94 }} transition={snap} />
      <svg width={px} height={px} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={px / 2} cy={px / 2} r={r} fill="none" stroke={on && !weekly ? h.color : "#E6E6E6"} strokeWidth={stroke} style={{ transition: "stroke .2s" }} />
        {weekly && (
          <motion.circle cx={px / 2} cy={px / 2} r={r} fill="none" stroke={h.color} strokeWidth={stroke} strokeLinecap="round"
            initial={false} animate={{ pathLength: progress, opacity: progress > 0 ? 1 : 0 }} transition={settle} />
        )}
      </svg>
      <AnimatePresence>
        {pulse > 0 && on && (
          <motion.span key={pulse} className="pointer-events-none absolute inset-0 rounded-full border-2" style={{ borderColor: h.color }}
            initial={{ opacity: 0.4, scale: 1 }} animate={{ opacity: 0, scale: 1.5 }} exit={{ opacity: 0 }} transition={{ duration: 0.55, ease: EASE_OUT }} />
        )}
      </AnimatePresence>
      <motion.span className="relative" initial={false} animate={{ scale: on ? [0.82, 1] : 1 }} transition={snap}>
        <Icon className={size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]"} style={{ color: on ? "#fff" : Icon === Check ? "#C4C4C4" : "#8A8A8A", transition: "color .2s" }} strokeWidth={Icon === Check ? 2.6 : 2.2} />
      </motion.span>
      {auto && <Lock className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-paper p-[2px] text-neutral-400 ring-1 ring-line" />}
    </motion.button>
  );
}

/** Last 7 days as small toggles (fix a missed day). */
export function WeekDots({ h }: { h: HabitView }) {
  const t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const [set, setSet] = useState(new Set(h.dates));
  const [, start] = useTransition();
  useEffect(() => setSet(new Set(h.dates)), [h.dates]);
  return (
    <div className="flex gap-1">
      {days.map((d) => {
        const on = set.has(d);
        return (
          <motion.button key={d} type="button" disabled={h.kind !== "manual"} whileTap={{ scale: 0.86 }}
            initial={false} animate={{ backgroundColor: on ? h.color : "rgba(245,245,245,1)", color: on ? "#FFFFFF" : "#A3A3A3" }} transition={snap}
            onClick={() => {
              const n = new Set(set);
              if (on) n.delete(d); else n.add(d);
              setSet(n);
              start(async () => { await toggleCheckAction(h.id, d); });
            }}
            title={d}
            aria-label={`${d}: ${on ? "done" : "not done"}`}
            className={`flex h-7 w-7 items-center justify-center rounded-md text-[10px] font-semibold disabled:cursor-default ${d === t ? "ring-1 ring-neutral-300 ring-offset-1" : ""}`}>
            {["S", "M", "T", "W", "T", "F", "S"][new Date(d + "T12:00:00Z").getUTCDay()]}
          </motion.button>
        );
      })}
    </div>
  );
}

/**
 * Heatmap of the last weeks, this week on the right. Weeks are laid out newest-first in a reversed, wrapping row
 * with the height of one row: when space is short, whole old weeks wrap out of sight (never this week, never half a week).
 */
export function Heatmap({ h, weeks = 20 }: { h: HabitView; weeks?: number }) {
  const t = today();
  const set = new Set(h.dates);
  const end = addDays(t, 6 - new Date(t + "T12:00:00Z").getUTCDay()); // Saturday of this week
  const start = addDays(end, -(weeks * 7 - 1));
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d))).reverse();
  return (
    <div className="-m-[3px] flex h-[101px] flex-row-reverse flex-wrap gap-[3px] overflow-hidden p-[3px]" title="This week is on the right">
      {cols.map((col, w) => (
        <div key={col[0]} className="flex shrink-0 animate-fade-in flex-col gap-[3px]" style={{ animationDelay: `${w * 14}ms` }}>
          {col.map((d) => (
            <span key={d} title={d} className="h-[11px] w-[11px] rounded-[3px]"
              style={{ background: d > t ? "transparent" : set.has(d) ? h.color : "#EFEFEF", outline: d === t ? "1.5px solid #A3A3A3" : undefined, outlineOffset: 1 }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function StreakBadge({ n, unit }: { n: number; unit: string }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium tabular-nums ${n ? "text-ink" : "text-neutral-400"}`} title={`${n} ${unit}${n === 1 ? "" : "s"} in a row`}>
      <Flame className={`h-3.5 w-3.5 ${n ? "text-ink" : ""}`} strokeWidth={2.2} /> {n} {unit}{n === 1 ? "" : "s"}
    </span>
  );
}
