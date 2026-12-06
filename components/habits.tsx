"use client";

import { useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Flame, Lock } from "lucide-react";
import { toggleCheckAction } from "@/app/actions";
import { AREA_ICONS } from "@/lib/area-style";
import { addDays, today } from "@/lib/dates";
import { celebrate } from "./confetti";

export type HabitView = {
  id: string; name: string; icon: string; color: string; areaName: string; kind: "manual" | "sahla-task";
  frequency: "daily" | "weekly"; target: number; dates: string[]; streak: number; best: number; weekCount: number; weekTarget: number;
};

/** Big tap target to check a habit for today (spring + ripple + confetti when all are done). */
export function HabitToggle({ h, allIds, size = "md" }: { h: HabitView; allIds?: string[]; size?: "sm" | "md" }) {
  const t = today();
  const [on, setOn] = useState(h.dates.includes(t));
  const [, start] = useTransition();
  const [burst, setBurst] = useState(0);
  useEffect(() => setOn(h.dates.includes(t)), [h.dates, t]);
  const Icon = AREA_ICONS[h.icon] ?? Check;
  const auto = h.kind !== "manual";
  const px = size === "sm" ? 40 : 52;
  return (
    <motion.button
      type="button"
      disabled={auto}
      aria-pressed={on}
      aria-label={`${h.name}: ${on ? "done today" : "not done today"}`}
      title={auto ? "Checked automatically when a Sahla task is done today" : undefined}
      whileTap={auto ? undefined : { scale: 0.85 }}
      onClick={(e) => {
        if (auto) return;
        const next = !on;
        setOn(next);
        if (next) {
          setBurst((b) => b + 1);
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          const others = (allIds ?? []).filter((id) => id !== h.id);
          const allDone = others.every((id) => document.querySelector(`[data-habit="${id}"][aria-pressed="true"]`));
          if (allIds && allDone) celebrate({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
        }
        start(async () => { const r = await toggleCheckAction(h.id); if (!r.ok) setOn(!next); });
      }}
      data-habit={h.id}
      className="relative flex shrink-0 items-center justify-center rounded-2xl disabled:cursor-default"
      style={{ width: px, height: px }}
    >
      <motion.span className="absolute inset-0 rounded-2xl border-2" initial={false}
        animate={on ? { backgroundColor: h.color, borderColor: h.color } : { backgroundColor: "#FFFFFF", borderColor: "#E5E5E5" }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }} />
      <AnimatePresence>
        {burst > 0 && on && (
          <motion.span key={burst} className="absolute inset-0 rounded-2xl" style={{ boxShadow: `0 0 0 0 ${h.color}` }}
            initial={{ opacity: 0.6, scale: 1 }} animate={{ opacity: 0, scale: 1.6 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
            <span className="absolute inset-0 rounded-2xl border-2" style={{ borderColor: h.color }} />
          </motion.span>
        )}
      </AnimatePresence>
      <motion.span className="relative" animate={on ? { scale: [1, 1.3, 1], rotate: [0, -10, 0] } : { scale: 1 }} transition={{ duration: 0.35 }}>
        <Icon className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} style={{ color: on ? "#fff" : h.color }} strokeWidth={2.4} />
      </motion.span>
      {auto && <Lock className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-paper p-0.5 text-neutral-400 ring-1 ring-line" />}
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
      {days.map((d, i) => {
        const on = set.has(d);
        return (
          <motion.button key={d} type="button" disabled={h.kind !== "manual"} whileTap={{ scale: 0.8 }}
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03 } }}
            onClick={() => {
              const n = new Set(set);
              if (on) n.delete(d); else n.add(d);
              setSet(n);
              start(async () => { await toggleCheckAction(h.id, d); });
            }}
            title={d}
            className="flex h-7 w-7 flex-col items-center justify-center rounded-lg text-[9px] font-bold transition-colors disabled:cursor-default"
            style={on ? { background: h.color, color: "#fff" } : { background: "#F5F5F5", color: "#A3A3A3" }}>
            {["S", "M", "T", "W", "T", "F", "S"][new Date(d + "T12:00:00Z").getUTCDay()]}
          </motion.button>
        );
      })}
    </div>
  );
}

/** GitHub-style heatmap of the last 20 weeks, cells pop in one by one. */
export function Heatmap({ h, weeks = 20 }: { h: HabitView; weeks?: number }) {
  const t = today();
  const set = new Set(h.dates);
  const end = addDays(t, 6 - new Date(t + "T12:00:00Z").getUTCDay()); // Saturday of this week
  const start = addDays(end, -(weeks * 7 - 1));
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  return (
    <div className="flex gap-[3px] overflow-x-auto pb-1">
      {cols.map((col, w) => (
        <div key={w} className="flex flex-col gap-[3px]">
          {col.map((d, i) => (
            <motion.span key={d} title={d}
              initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: (w * 7 + i) * 0.003, type: "spring", stiffness: 500, damping: 30 }}
              className="h-3 w-3 rounded-[3px]"
              style={{ background: d > t ? "transparent" : set.has(d) ? h.color : "#EFEFEF", outline: d === t ? `1.5px solid ${h.color}` : undefined, outlineOffset: 1 }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function StreakBadge({ n, unit }: { n: number; unit: string }) {
  return (
    <span className={`chip gap-1 ${n ? "bg-brand/10 text-brand" : "bg-mist text-muted"}`}>
      <Flame className={`h-3 w-3 ${n ? "animate-flicker" : ""}`} /> {n} {unit}{n === 1 ? "" : "s"}
    </span>
  );
}
