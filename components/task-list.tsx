"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Bot, Repeat, User } from "lucide-react";
import { toggleDoneAction } from "@/app/actions";
import { relDay, today } from "@/lib/dates";
import { LABELS, type Task, type TaskStatus } from "@/lib/types";
import { EASE_OUT, smooth, snap } from "@/lib/motion";
import { celebrate } from "./confetti";
import { toast } from "./toast";

export type Lookup = Record<string, { name: string; color?: string }>;

/**
 * Round checkbox that also shows the status: half-filled = in progress, dashed red = blocked.
 * Checking it fills the circle, draws the tick and sends one soft ring outwards.
 */
export function Check3({ checked, onToggle, color = "#0A0A0A", size = 20, disabled, status }: {
  checked: boolean; onToggle: () => void; color?: string; size?: number; disabled?: boolean; status?: TaskStatus;
}) {
  const [pulse, setPulse] = useState(0);
  const doing = !checked && status === "doing";
  const blocked = !checked && status === "blocked";
  const label = checked ? "Mark as not done" : `Mark as done${doing ? " (in progress)" : blocked ? " (blocked)" : ""}`;
  return (
    <motion.button
      type="button" role="checkbox" aria-checked={checked} aria-label={label} title={doing ? "In progress" : blocked ? "Blocked" : undefined} disabled={disabled}
      onClick={(e) => { e.preventDefault(); if (!checked) setPulse((p) => p + 1); onToggle(); }}
      whileTap={{ scale: 0.86 }} transition={snap}
      className={`group/check relative flex shrink-0 items-center justify-center rounded-full ${blocked ? "border-[1.5px] border-dashed border-brand" : ""}`}
      style={{ width: size, height: size }}
    >
      {!blocked && (
        <motion.span className="absolute inset-0 rounded-full border-[1.5px]" initial={false}
          animate={checked ? { backgroundColor: color, borderColor: color } : { backgroundColor: "rgba(255,255,255,1)", borderColor: doing ? color : "#CFCFCF" }}
          transition={snap} />
      )}
      {!checked && !blocked && !doing && <span className="absolute inset-0 rounded-full border-[1.5px] border-neutral-400 opacity-0 transition-opacity duration-160 group-hover/check:opacity-100" />}
      {doing && <span className="absolute inset-[4px] rounded-full" style={{ background: `conic-gradient(${color} 0 50%, transparent 0)` }} />}
      <svg viewBox="0 0 24 24" className="relative" style={{ width: size * 0.62, height: size * 0.62 }} fill="none" aria-hidden>
        <motion.path d="M5 12.5l4.2 4.2L19 7" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round"
          initial={false} animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }} transition={{ duration: checked ? 0.28 : 0.12, ease: EASE_OUT, delay: checked ? 0.06 : 0 }} />
      </svg>
      <AnimatePresence>
        {pulse > 0 && checked && (
          <motion.span key={pulse} className="pointer-events-none absolute inset-0 rounded-full border-2" style={{ borderColor: color }}
            initial={{ opacity: 0.45, scale: 1 }} animate={{ opacity: 0, scale: 1.9 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE_OUT }} />
        )}
      </AnimatePresence>
    </motion.button>
  );
}

const AGENT_ICON = { owner: User, claude: Bot, codex: Bot, antigravity: Bot, dev: User } as const;

function Row({ task, projects, areas, showArea, back, onDone }: { task: Task; projects: Lookup; areas: Lookup; showArea: boolean; back: string; onDone?: () => void }) {
  const [done, setDone] = useState(task.status === "done");
  const [, start] = useTransition();
  useEffect(() => setDone(task.status === "done"), [task.status]);
  const t0 = today();
  const area = areas[task.areaId];
  const late = !done && !!task.due && task.due < t0;
  const isToday = !done && task.due === t0;
  const project = task.projectId ? projects[task.projectId] : undefined;
  const Agent = AGENT_ICON[task.assignee] ?? Bot;
  return (
    <div className="group relative -mx-2 flex min-h-[40px] items-center gap-3 rounded-lg px-2 py-1.5 transition-colors duration-160 ease-out hover:bg-mist/70">
      <Check3 checked={done} status={task.status} color={area?.color ?? "#0A0A0A"} onToggle={() => {
        const next = !done;
        setDone(next);
        if (next) onDone?.();
        start(() => toggleDoneAction(task.id, next));
        if (next) toast("Done", { undo: () => { setDone(false); start(() => toggleDoneAction(task.id, false)); } });
      }} />
      <Link href={`/tasks/${task.id}?back=${encodeURIComponent(back)}`} className="min-w-0 flex-1 rounded-sm" dir="auto">
        <span className={`relative inline-block max-w-full truncate align-middle text-sm transition-colors duration-240 ${done ? "text-neutral-400" : "text-ink"}`}>
          {task.priority === "high" && !done && <span className="me-2 inline-block h-1.5 w-1.5 -translate-y-px rounded-full bg-brand align-middle" aria-label="High priority" />}
          {task.title}
          <motion.span className="absolute inset-x-0 top-1/2 h-px origin-left bg-neutral-400" initial={false}
            animate={{ scaleX: done ? 1 : 0 }} transition={{ duration: 0.3, ease: EASE_OUT }} />
        </span>
      </Link>
      <div className="hidden min-w-0 shrink items-center gap-3 text-xs text-muted sm:flex">
        {task.repeat && <Repeat className="h-3.5 w-3.5 shrink-0 text-neutral-400" aria-label="Repeats" />}
        {(showArea && area) || project ? (
          <span className="flex min-w-0 items-center gap-1.5">
            {showArea && area && <span className="shrink-0 text-neutral-600">{area.name}</span>}
            {showArea && area && project && <span className="text-neutral-300">/</span>}
            {project && <Link href={`/projects/${task.projectId}`} className="max-w-[150px] truncate transition-colors hover:text-ink" dir="auto">{project.name}</Link>}
          </span>
        ) : null}
        {task.assignee !== "owner" && (
          <span className="flex shrink-0 items-center gap-1" title={`Assigned to ${LABELS[task.assignee]}`}>
            <Agent className="h-3.5 w-3.5 text-neutral-400" /> {LABELS[task.assignee]}
          </span>
        )}
      </div>
      {task.status === "blocked" && !done && <span className="shrink-0 text-xs font-semibold text-brand">Blocked</span>}
      {task.due && (
        <span className={`min-w-[68px] shrink-0 whitespace-nowrap text-right text-xs tabular-nums ${late ? "font-semibold text-brand" : isToday ? "font-semibold text-ink" : "text-muted"}`} title={task.due}>
          {relDay(task.due)}
          {task.remindAt && !done && <span className="ms-1 inline-flex items-center gap-0.5 font-normal text-neutral-500"><Bell className="h-3 w-3" aria-label="Reminder" />{task.remindAt}</span>}
        </span>
      )}
    </div>
  );
}

/** Task list: rows slide in and out smoothly when tasks are added or completed (nothing animates on page load). */
export function TaskList({
  tasks, projects, areas, showArea = true, back, empty, celebrateWhenEmpty,
}: { tasks: Task[]; projects: Lookup; areas: Lookup; showArea?: boolean; back: string; empty?: React.ReactNode; celebrateWhenEmpty?: boolean }) {
  const [left, setLeft] = useState(tasks.filter((t) => t.status !== "done").length);
  useEffect(() => setLeft(tasks.filter((t) => t.status !== "done").length), [tasks]);
  return (
    <div>
      <AnimatePresence initial={false}>
        {tasks.map((t) => (
          <motion.div
            key={t.id}
            layout="position"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ ...smooth, opacity: { duration: 0.2, ease: EASE_OUT } }}
            className="overflow-hidden px-2 -mx-2"
          >
            <Row task={t} projects={projects} areas={areas} showArea={showArea} back={back} onDone={() => {
              const n = left - 1;
              setLeft(n);
              if (celebrateWhenEmpty && n === 0 && tasks.length > 0) celebrate();
            }} />
          </motion.div>
        ))}
      </AnimatePresence>
      {!tasks.length && empty}
    </div>
  );
}
