"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { GripVertical, Repeat } from "lucide-react";
import { moveTaskAction } from "@/app/actions";
import { Check3 } from "./task-list";
import { relDay, today } from "@/lib/dates";
import { LABELS, TASK_STATUSES, type Task, type TaskStatus } from "@/lib/types";
import { celebrate } from "./confetti";
import { smooth, snap } from "@/lib/motion";

const COL_DOT: Record<TaskStatus, string> = { todo: "#D4D4D4", doing: "#0A0A0A", blocked: "#E10600", done: "#A3A3A3" };

/** Kanban board: drag & drop (desktop), status menu (phone). Cards fly to their new column (shared layout). */
export function Board({ tasks: initial, back, color = "#0A0A0A" }: { tasks: Task[]; back: string; color?: string }) {
  const [tasks, setTasks] = useState(initial);
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);
  const [, start] = useTransition();
  useEffect(() => setTasks(initial), [initial]);

  const move = (id: string, status: TaskStatus) => {
    const t = tasks.find((x) => x.id === id);
    if (!t || t.status === status) return;
    if (status === "done") celebrate({ count: 60 });
    setTasks((ts) => ts.map((x) => (x.id === id ? { ...x, status } : x)));
    start(() => moveTaskAction(id, status));
  };
  const t0 = today();

  return (
    <LayoutGroup>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {TASK_STATUSES.map((s) => {
          const col = tasks.filter((t) => t.status === s);
          return (
            <motion.section
              key={s}
              layout
              onDragOver={(e) => { e.preventDefault(); setOver(s); }}
              onDragLeave={() => setOver((o) => (o === s ? null : o))}
              onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (id) move(id, s); setOver(null); setDrag(null); }}
              className={`min-h-[170px] rounded-2xl p-2.5 ring-1 ring-inset transition-[background-color,box-shadow] duration-160 ${over === s ? "bg-paper ring-2 ring-neutral-300" : "bg-black/[.03] ring-transparent"}`}
            >
              <h2 className="mb-2.5 flex items-center gap-2 px-1.5 pt-1 text-[13px] font-semibold">
                <span className="h-2 w-2 rounded-full" style={{ background: s === "doing" ? color : COL_DOT[s] }} /> {LABELS[s]}
                <span className="count ms-auto">{col.length}</span>
              </h2>
              <div className="space-y-2">
                <AnimatePresence mode="popLayout">
                  {col.map((t) => (
                    <motion.article
                      key={t.id}
                      layoutId={`card-${t.id}`}
                      layout
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: drag === t.id ? 0.45 : 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={smooth}
                      className="group cursor-grab rounded-xl border border-line bg-paper p-3 shadow-soft transition-colors duration-160 hover:border-neutral-300 active:cursor-grabbing"
                    >
                      <div
                        draggable
                        onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; setDrag(t.id); }}
                        onDragEnd={() => { setDrag(null); setOver(null); }}
                      >
                        <div className="flex items-start gap-2">
                          <Check3 checked={t.status === "done"} status={t.status} color={color} size={18} onToggle={() => move(t.id, t.status === "done" ? "todo" : "done")} />
                          <Link href={`/tasks/${t.id}?back=${encodeURIComponent(back)}`} className={`min-w-0 flex-1 text-sm leading-snug transition-colors hover:text-neutral-600 ${t.status === "done" ? "text-neutral-400 line-through" : ""}`} dir="auto">
                            {t.title}
                          </Link>
                          <GripVertical className="h-4 w-4 shrink-0 text-neutral-300 opacity-0 transition group-hover:opacity-100" />
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 ps-[26px] text-xs text-muted">
                          <select value={t.status} onChange={(e) => move(t.id, e.target.value as TaskStatus)} aria-label="Status"
                            className="chip cursor-pointer appearance-none border-0 bg-mist py-1 text-neutral-700 md:hidden">
                            {TASK_STATUSES.map((x) => <option key={x} value={x}>{LABELS[x]}</option>)}
                          </select>
                          {t.repeat && <Repeat className="h-3.5 w-3.5 text-neutral-400" />}
                          {t.assignee !== "owner" && <span>{LABELS[t.assignee]}</span>}
                          {t.priority === "high" && <span className="inline-flex items-center gap-1 font-medium text-brand"><span className="h-1.5 w-1.5 rounded-full bg-brand" />High</span>}
                          {t.due && (
                            <span className={`tabular-nums ${t.status !== "done" && t.due < t0 ? "font-semibold text-brand" : t.due === t0 ? "font-semibold text-ink" : ""}`}>{relDay(t.due)}</span>
                          )}
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </AnimatePresence>
                {!col.length && <p className="rounded-xl border border-dashed border-neutral-200 py-6 text-center text-xs text-neutral-400">Drop tasks here</p>}
              </div>
            </motion.section>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
