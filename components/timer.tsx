"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Coffee, Pause, Play, RotateCcw, Square, Target, Timer as TimerIcon } from "lucide-react";
import Link from "next/link";
import { useTimer } from "./timer-context";

type Opt = { id: string; name: string; color: string };
type TaskOpt = { id: string; title: string; areaId: string };
const PRESETS = { focus: [25, 50, 90], break: [5, 15] };

function mmss(sec: number) {
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

/** Full timer card: pick area + task, presets, animated ring. */
export function FocusTimer({ areas, tasks }: { areas: Opt[]; tasks: TaskOpt[] }) {
  const { s, left, running, start, pause, reset, set, stopAndSave, defaults } = useTimer();
  const area = areas.find((a) => a.id === s.areaId) ?? areas[0];
  const color = s.mode === "focus" ? area?.color ?? "#0A0A0A" : "#737373";
  const pct = s.total ? 1 - left / s.total : 0;
  const R = 62, C = 2 * Math.PI * R;
  const areaTasks = tasks.filter((t) => t.areaId === s.areaId);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex gap-1 rounded-xl bg-mist p-1 text-xs font-semibold">
        {(["focus", "break"] as const).map((m) => (
          <button key={m} onClick={() => reset(m)} disabled={running} className="relative z-10 flex items-center gap-1 rounded-lg px-3 py-1.5 disabled:cursor-not-allowed">
            {s.mode === m && <motion.span layoutId="timer-mode" className="absolute inset-0 -z-10 rounded-lg bg-paper shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
            {m === "focus" ? <Target className="h-3.5 w-3.5" /> : <Coffee className="h-3.5 w-3.5" />}
            <span className={s.mode === m ? "text-ink" : "text-muted"}>{m === "focus" ? "Focus" : "Break"}</span>
          </button>
        ))}
      </div>

      <motion.div className="relative" animate={running ? { scale: [1, 1.015, 1] } : { scale: 1 }} transition={running ? { duration: 2.4, repeat: Infinity, ease: "easeInOut" } : {}}>
        <svg width="160" height="160" viewBox="0 0 160 160" className="-rotate-90">
          <circle cx="80" cy="80" r={R} fill="none" stroke="#F0F0F0" strokeWidth="11" />
          <motion.circle cx="80" cy="80" r={R} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round" strokeDasharray={C}
            animate={{ strokeDashoffset: C * (1 - pct) }} transition={{ duration: 0.4, ease: "linear" }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <AnimatePresence mode="popLayout">
            <motion.span key={s.finished ? "done" : "time"} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
              className="text-[34px] font-black tabular-nums tracking-tight">
              {s.finished ? <Check className="h-10 w-10" strokeWidth={3} /> : mmss(left)}
            </motion.span>
          </AnimatePresence>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            {s.finished ? (s.saved ? "saved" : "done!") : running ? (s.mode === "focus" ? area?.name : "break") : "ready"}
          </span>
        </div>
      </motion.div>

      {!running && !s.finished && (
        <div className="flex gap-1">
          {PRESETS[s.mode].map((m) => (
            <button key={m} onClick={() => reset(s.mode, m)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${s.total === m * 60 ? "bg-ink text-white" : "bg-mist text-muted hover:text-ink"}`}>
              {m}m
            </button>
          ))}
        </div>
      )}

      {s.mode === "focus" && (
        <div className="grid w-full gap-2">
          <div className="flex flex-wrap justify-center gap-1">
            {areas.map((a) => (
              <button key={a.id} disabled={running} onClick={() => set({ areaId: a.id, taskId: "" })}
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition disabled:opacity-60 ${s.areaId === a.id ? "text-white" : "bg-mist text-neutral-600 hover:text-ink"}`}
                style={s.areaId === a.id ? { background: a.color } : undefined}>
                {a.name}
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
      <p className="text-center text-[11px] text-neutral-400">Finished focus sessions are saved to the area’s time ({defaults.focus}m default).</p>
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
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full bg-ink py-1.5 pl-3 pr-1.5 text-white shadow-lift lg:bottom-6">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" style={{ background: s.mode === "focus" ? area?.color ?? "#E10600" : "#a3a3a3" }} />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ background: s.mode === "focus" ? area?.color ?? "#E10600" : "#a3a3a3" }} />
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
