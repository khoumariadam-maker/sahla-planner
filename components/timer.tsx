"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Coffee, Pause, Play, RotateCcw, Square, Target, Timer as TimerIcon } from "lucide-react";
import Link from "next/link";
import { useTimer } from "./timer-context";
import { EASE_OUT, snap } from "@/lib/motion";

type Opt = { id: string; name: string; color: string };
type TaskOpt = { id: string; title: string; areaId: string };
const PRESETS = { focus: [25, 50, 90], break: [5, 15] };

function mmss(sec: number) {
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

/** Full timer card: pick area + task, presets, animated ring. */
export function FocusTimer({ areas, tasks }: { areas: Opt[]; tasks: TaskOpt[] }) {
  const { s, left, running, start, pause, reset, set, stopAndSave } = useTimer();
  const area = areas.find((a) => a.id === s.areaId) ?? areas[0];
  const color = s.mode === "focus" ? area?.color ?? "#0A0A0A" : "#737373";
  const pct = s.total ? 1 - left / s.total : 0;
  const R = 62, C = 2 * Math.PI * R;
  const areaTasks = tasks.filter((t) => t.areaId === s.areaId);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex gap-0.5 rounded-lg bg-mist p-0.5 text-xs font-semibold">
        {(["focus", "break"] as const).map((m) => (
          <button key={m} onClick={() => reset(m)} disabled={running} className="relative z-10 flex items-center gap-1.5 rounded-md px-3 py-1.5 disabled:cursor-not-allowed">
            {s.mode === m && <motion.span layoutId="timer-mode" className="absolute inset-0 -z-10 rounded-md bg-paper shadow-[0_1px_2px_rgba(10,10,10,.08)]" transition={snap} />}
            {m === "focus" ? <Target className="h-3.5 w-3.5" /> : <Coffee className="h-3.5 w-3.5" />}
            <span className={s.mode === m ? "text-ink" : "text-muted"}>{m === "focus" ? "Focus" : "Break"}</span>
          </button>
        ))}
      </div>

      <div className="relative">
        <svg width="156" height="156" viewBox="0 0 160 160" className="-rotate-90">
          <circle cx="80" cy="80" r={R} fill="none" stroke="#F0F0F0" strokeWidth="8" />
          <motion.circle cx="80" cy="80" r={R} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={C}
            initial={false} animate={{ strokeDashoffset: C * (1 - pct), stroke: color }} transition={{ strokeDashoffset: { duration: 1, ease: "linear" }, stroke: { duration: 0.3 } }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={s.finished ? "done" : "time"} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.2, ease: EASE_OUT }}
              className="text-[34px] font-semibold tabular-nums tracking-[-0.03em]">
              {s.finished ? <Check className="h-9 w-9" strokeWidth={2.6} /> : mmss(left)}
            </motion.span>
          </AnimatePresence>
          <span className="mt-0.5 text-[11px] font-medium text-muted">
            {s.finished ? (s.saved ? "Saved" : "Done") : running ? (s.mode === "focus" ? area?.name : "Break") : left < s.total && left > 0 ? "Paused" : "Ready"}
          </span>
        </div>
      </div>

      {!running && !s.finished && (
        <div className="flex gap-1">
          {PRESETS[s.mode].map((m) => (
            <button key={m} onClick={() => reset(s.mode, m)} className={`rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors duration-160 ${s.total === m * 60 ? "bg-ink text-white" : "text-muted hover:bg-mist hover:text-ink"}`}>
              {m}m
            </button>
          ))}
        </div>
      )}

      {s.mode === "focus" && (
        <div className="grid w-full grid-cols-1 gap-2">
          <div className="mx-auto flex w-max max-w-full gap-0.5 overflow-x-auto [scrollbar-width:none]">
            {areas.map((a) => (
              <button key={a.id} disabled={running} onClick={() => set({ areaId: a.id, taskId: "" })}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors duration-160 disabled:opacity-60 ${s.areaId === a.id ? "bg-paper text-ink ring-1 ring-inset ring-neutral-300" : "text-neutral-500 hover:text-ink"}`}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: a.color }} /> {a.name}
              </button>
            ))}
          </div>
          <select value={s.taskId} disabled={running} onChange={(e) => set({ taskId: e.target.value, label: e.target.value ? areaTasks.find((t) => t.id === e.target.value)?.title ?? "" : s.label })}
            className="input py-1.5 text-xs" aria-label="Task">
            <option value="">No specific task</option>
            {areaTasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          {!s.taskId && (
            <input value={s.label} disabled={running} onChange={(e) => set({ label: e.target.value })} placeholder="What are you focusing on?" className="input py-1.5 text-center text-xs" dir="auto" />
          )}
        </div>
      )}

      <div className="flex gap-2">
        {running ? (
          <>
            <motion.button whileTap={{ scale: 0.94 }} className="btn" onClick={pause}><Pause className="h-4 w-4" /> Pause</motion.button>
            {s.mode === "focus" && <motion.button whileTap={{ scale: 0.94 }} className="btn-ghost" onClick={stopAndSave} title="Stop and save the time so far"><Square className="h-4 w-4" /></motion.button>}
          </>
        ) : (
          <motion.button whileTap={{ scale: 0.94 }} className="btn" onClick={() => (s.finished ? reset() : start())}>
            {s.finished ? <><RotateCcw className="h-4 w-4" /> Again</> : <><Play className="h-4 w-4" /> {left < s.total && left > 0 ? "Resume" : "Start"}</>}
          </motion.button>
        )}
        {!running && !s.finished && left < s.total && (
          <motion.button whileTap={{ scale: 0.94 }} className="btn-ghost" aria-label="Reset" onClick={() => reset()}><RotateCcw className="h-4 w-4" /></motion.button>
        )}
      </div>
    </div>
  );
}

/** Floating pill while the timer runs on another page. */
export function MiniTimer({ areas }: { areas: Opt[] }) {
  const { s, left, running, pause, start } = useTimer();
  const area = areas.find((a) => a.id === s.areaId);
  const show = running || (s.finished && !s.saved);
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ opacity: 0, y: 30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: 0.9 }}
          transition={snap}
          className="fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full bg-ink py-1.5 pl-3 pr-1.5 text-white shadow-lift lg:bottom-6">
          <span className="relative flex h-2.5 w-2.5">
            <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${running ? "animate-breathe" : ""}`} style={{ background: s.mode === "focus" ? area?.color ?? "#E10600" : "#a3a3a3" }} />
          </span>
          <Link href="/today" className="flex items-center gap-1.5 text-sm font-bold tabular-nums">
            <TimerIcon className="h-3.5 w-3.5 opacity-70" /> {mmss(left)}
          </Link>
          <button onClick={running ? pause : start} className="rounded-full bg-white/15 p-1.5 transition hover:bg-white/25" aria-label={running ? "Pause" : "Resume"}>
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
