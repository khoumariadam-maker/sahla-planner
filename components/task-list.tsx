"use client";

import { anchorSheet } from "./sheet";
import Link from "next/link";
import { useEffect, useState, useRef, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { moveTaskAction } from "@/app/actions";
import { relDay, today } from "@/lib/dates";
import { type Task, type TaskStatus } from "@/lib/types";
import { fade, snap, smooth } from "@/lib/motion";
import { useTaskOrigin } from "./task-motion";
import { toast } from "./toast";

export type Lookup = Record<string, { name: string; color?: string }>;

/**
 * Round checkbox that also shows the status: half-filled = in progress, dashed red = blocked.
 * Checking it fills the circle, draws the tick.
 */
export function Check3({ checked, onToggle, color = "#0A0A0A", size = 20, disabled, status }: {
  checked: boolean; onToggle: () => void; color?: string; size?: number; disabled?: boolean; status?: TaskStatus;
}) {
  const reduce = useReducedMotion();
  const doing = !checked && status === "doing";
  const blocked = !checked && status === "blocked";
  const label = checked ? "Mark as not done" : `Mark as done${doing ? " (in progress)" : blocked ? " (blocked)" : ""}`;
  return (
    <motion.button
      type="button" role="checkbox" aria-checked={checked} aria-label={label} title={doing ? "In progress" : blocked ? "Blocked" : undefined} disabled={disabled}
      onClick={(e) => { e.preventDefault(); onToggle(); }}
      transition={snap}
      className="group/check relative flex shrink-0 items-center justify-center">
      <span className={`relative flex shrink-0 items-center justify-center rounded-full ${blocked ? "border-[1.5px] border-dashed border-brand" : ""}`}
      style={{ width: size, height: size }}
    >
      {!blocked && (
        <motion.span className="absolute inset-0 rounded-full border-[1.5px]" initial={false}
          style={checked ? { backgroundColor: color, borderColor: color } : { backgroundColor: "rgba(255,255,255,1)", borderColor: doing ? color : "#CFCFCF" }}
          transition={snap} />
      )}
      {!checked && !blocked && !doing && <span className="absolute inset-0 rounded-full border-[1.5px] border-neutral-400 opacity-0 transition-opacity duration-160 group-hover/check:opacity-100" />}
      {doing && <span className="absolute inset-[4px] rounded-full" style={{ background: color, clipPath: "inset(0 0 0 50%)" }} />}
      <svg viewBox="0 0 24 24" className="relative" style={{ width: size * 0.62, height: size * 0.62 }} fill="none" aria-hidden>
        <motion.path d="M5 12.5l4.2 4.2L19 7" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round"
          initial={false} animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }} transition={reduce ? { pathLength: { type: false }, opacity: fade } : snap} />
      </svg>
      </span>
    </motion.button>
  );
}


function Row({ task, projects, areas, showArea, back }: { task: Task; projects: Lookup; areas: Lookup; showArea: boolean; back: string; }) {
  const [done, setDone] = useState(task.status === "done");
  const [, start] = useTransition();
  const origin = useTaskOrigin(task.title);
  const serial = useRef(0);
  const reduced = useReducedMotion();
  function change(next: boolean) {
    const ticket = ++serial.current;
    const restore = task.status === "done" ? "todo" : task.status;
    setDone(next);
    const save = (status: TaskStatus) => start(async () => {
      try { await moveTaskAction(task.id, status); }
      catch { if (ticket === serial.current) setDone(!next); toast("Could not save task", { error: true }); }
    });
    if (!next) { save(restore); return; }
    let sent = false;
    toast("Done", { undo: () => {
      if (ticket !== serial.current) return;
      serial.current++;
      setDone(false);
      if (sent) save(restore);
    } });
    // Defer the write until the tick is visible. A second tap cancels it.
    window.setTimeout(() => {
      if (ticket !== serial.current) return;
      sent = true;
      save("done");
    }, reduced ? 0 : 210);
  }
  useEffect(() => setDone(task.status === "done"), [task.status]);
  const t0 = today();
  const area = areas[task.areaId];
  const late = !done && !!task.due && task.due < t0;
  const isToday = !done && task.due === t0;
  return (
    <div ref={origin} className="group relative -mx-2 flex min-h-[40px] items-center gap-3 rounded-lg px-2 py-1 hover:bg-mist/70">
      <Check3 checked={done} status={task.status} color={area?.color ?? "#0A0A0A"} onToggle={() => change(!done)} />
      <Link data-task="" scroll={false} onClick={e => anchorSheet(e.currentTarget)} href={`/tasks/${task.id}?back=${encodeURIComponent(back)}`} className="min-w-0 flex-1 rounded-sm" dir="auto">
        <span className={`relative inline-block max-w-full truncate align-middle text-sm ${done ? "text-neutral-400" : "text-ink"}`}>

          {task.title}
          <motion.span className="absolute inset-x-0 top-1/2 h-px origin-left bg-neutral-400" initial={false}
            animate={{ scaleX: done ? 1 : 0 }} transition={snap} />
        </span>
      </Link>
      {showArea && area && <span className="hidden text-xs text-muted sm:inline">{area.name}</span>}
      {task.status === "blocked" && !done && <span className="shrink-0 text-xs font-semibold text-brand">Blocked</span>}
      {task.due && (
        <span className={`min-w-[68px] shrink-0 whitespace-nowrap text-right text-xs tabular-nums ${late ? "font-semibold text-brand" : isToday ? "font-semibold text-ink" : "text-muted"}`} title={task.due}>
          {relDay(task.due)}

        </span>
      )}
    </div>
  );
}

/** Task list: rows slide in and out smoothly when tasks are added or completed (nothing animates on page load). */
export function TaskList({
  tasks, projects, areas, showArea = true, back, empty,
}: { tasks: Task[]; projects: Lookup; areas: Lookup; showArea?: boolean; back: string; empty?: React.ReactNode; }) {
  return (
    <div className="relative">
      <AnimatePresence initial={false} mode="popLayout">
        {tasks.map((t) => (
          <motion.div
            key={t.id}
            layout="position"
            initial={false}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ ...smooth, opacity: fade }}
            className="overflow-hidden px-2 -mx-2"
          >
            <Row task={t} projects={projects} areas={areas} showArea={showArea} back={back} />
          </motion.div>
        ))}
      </AnimatePresence>
      {!tasks.length && empty}
    </div>
  );
}
