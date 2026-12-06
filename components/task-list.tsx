"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Repeat } from "lucide-react";
import { toggleDoneAction } from "@/app/actions";
import { relDay, today } from "@/lib/dates";
import { LABELS, type Task } from "@/lib/types";
import { celebrate } from "./confetti";

export type Lookup = Record<string, { name: string; color?: string }>;

/** Round checkbox: spring pop, optimistic. */
export function Check3({ checked, onToggle, color = "#0A0A0A", size = 22, disabled }: { checked: boolean; onToggle: () => void; color?: string; size?: number; disabled?: boolean }) {
  return (
    <motion.button
      type="button" role="checkbox" aria-checked={checked} aria-label={checked ? "Mark as not done" : "Mark as done"} disabled={disabled}
      onClick={(e) => { e.preventDefault(); onToggle(); }}
      whileTap={{ scale: 0.8 }} whileHover={{ scale: 1.08 }}
      animate={checked ? { backgroundColor: color, borderColor: color } : { backgroundColor: "#FFFFFF", borderColor: "#D4D4D4" }}
      transition={{ type: "spring", stiffness: 500, damping: 25 }}
      className="flex shrink-0 items-center justify-center rounded-full border-2"
      style={{ width: size, height: size }}
    >
      <AnimatePresence>
        {checked && (
          <motion.span initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 600, damping: 20 }}>
            <Check className="text-white" style={{ width: size * 0.55, height: size * 0.55 }} strokeWidth={3.5} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

function Row({ task, projects, areas, showArea, back, onDone }: { task: Task; projects: Lookup; areas: Lookup; showArea: boolean; back: string; onDone?: () => void }) {
  const [done, setDone] = useState(task.status === "done");
  const [, start] = useTransition();
  useEffect(() => setDone(task.status === "done"), [task.status]);
  const t0 = today();
  const area = areas[task.areaId];
  const late = !done && task.due && task.due < t0;
  return (
    <div className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-mist/70">
      <Check3 checked={done} color={area?.color ?? "#0A0A0A"} onToggle={() => {
        const next = !done;
        setDone(next);
        if (next) onDone?.();
        start(() => toggleDoneAction(task.id, next));
      }} />
      <Link href={`/tasks/${task.id}?back=${encodeURIComponent(back)}`} className="min-w-0 flex-1" dir="auto">
        <span className={`relative inline-block max-w-full truncate align-middle text-sm font-medium transition-colors ${done ? "text-muted" : "text-ink"}`}>
          {task.priority === "high" && !done && <span className="me-1.5 inline-block h-1.5 w-1.5 -translate-y-0.5 rounded-full bg-brand" />}
          {task.title}
          <motion.span className="absolute left-0 top-1/2 h-[1.5px] bg-muted" initial={false} animate={{ width: done ? "100%" : "0%" }} transition={{ duration: 0.25 }} />
        </span>
      </Link>
      <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
        {task.repeat && <Repeat className="h-3.5 w-3.5 text-neutral-400" aria-label="Repeats" />}
        {showArea && area && (
          <span className="chip" style={{ background: `${area.color}14`, color: area.color }}>{area.name}</span>
        )}
        {task.projectId && projects[task.projectId] && (
          <Link href={`/projects/${task.projectId}`} className="chip max-w-[140px] truncate bg-mist text-neutral-700 hover:bg-line" dir="auto">{projects[task.projectId].name}</Link>
        )}
        {task.assignee !== "owner" && <span className="chip bg-paper text-neutral-600 ring-1 ring-line">{LABELS[task.assignee]}</span>}
        {(task.status === "doing" || task.status === "blocked") && !done && (
          <span className={`chip ${task.status === "doing" ? "bg-ink text-white" : "bg-brand text-white"}`}>{LABELS[task.status]}</span>
        )}
      </div>
      {task.due && (
        <span className={`chip ${late ? "bg-brand text-white" : task.due === t0 && !done ? "bg-ink text-white" : "bg-mist text-neutral-700"}`} title={task.due}>{relDay(task.due)}</span>
      )}
    </div>
  );
}

/** Animated task list: rows enter with a stagger, leave smoothly when completed, reorder with layout animation. */
export function TaskList({
  tasks, projects, areas, showArea = true, back, empty, celebrateWhenEmpty,
}: { tasks: Task[]; projects: Lookup; areas: Lookup; showArea?: boolean; back: string; empty?: React.ReactNode; celebrateWhenEmpty?: boolean }) {
  const [left, setLeft] = useState(tasks.filter((t) => t.status !== "done").length);
  useEffect(() => setLeft(tasks.filter((t) => t.status !== "done").length), [tasks]);
  return (
    <motion.div layout>
      <AnimatePresence initial={true} mode="popLayout">
        {tasks.map((t, i) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 12) * 0.03, type: "spring", stiffness: 400, damping: 32 } }}
            exit={{ opacity: 0, x: 24, height: 0, transition: { duration: 0.28 } }}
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
    </motion.div>
  );
}
