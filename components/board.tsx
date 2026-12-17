"use client";

import { useEffect, useState, useTransition } from "react";
import { useTaskOrigin } from "./task-motion";
import { anchorSheet } from "./sheet";
import Link from "next/link";
import { LayoutGroup, motion } from "framer-motion";
import { GripVertical } from "lucide-react";
import { moveTaskAction } from "@/app/actions";
import { toast } from "./toast";
import { Check3 } from "./task-list";
import { relDay, today } from "@/lib/dates";
import { LABELS, TASK_STATUSES, type Task, type TaskStatus } from "@/lib/types";
import { smooth } from "@/lib/motion";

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
    setTasks((ts) => ts.map((x) => (x.id === id ? { ...x, status } : x)));
    start(async () => {
      try { await moveTaskAction(id, status); }
      catch { setTasks(initial); toast("Could not move task", { error: true }); }
    });
    if (status === "done") toast("Done", { undo: () => {
      setTasks(ts => ts.map(x => x.id === id ? { ...x, status: t.status } : x));
      start(() => moveTaskAction(id, t.status));
    } });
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
              layout="position" transition={smooth}
              onDragOver={(e) => { e.preventDefault(); setOver(s); }}
              onDragLeave={() => setOver((o) => (o === s ? null : o))}
              onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (id) move(id, s); setOver(null); setDrag(null); }}
              className={`min-h-[170px] rounded-2xl p-2 ring-1 ring-inset ${over === s ? "bg-paper ring-2 ring-neutral-300" : "bg-black/[.03] ring-transparent"}`}
            >
              <h2 className="mb-2 flex items-center gap-2 px-1 pt-1 text-xs font-semibold">
                {LABELS[s]}<span className="count ms-auto">{col.length}</span>
              </h2>
              <div className="space-y-2">
                  {col.map((t) => (
                    <motion.article
                      key={t.id}
                      layoutId={`card-${t.id}`}
                      layout
                      initial={false}
                      animate={{ opacity: drag === t.id ? 0.45 : 1, scale: 1 }}

                      transition={smooth}
                      className="group cursor-grab rounded-xl border border-line bg-paper p-3 shadow-soft hover:border-neutral-300 active:cursor-grabbing"
                    >
                      <TaskSurface title={t.title}
                        draggable
                        onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; setDrag(t.id); }}
                        onDragEnd={() => { setDrag(null); setOver(null); }}
                      >
                        <div className="flex items-start gap-2">
                          <Check3 checked={t.status === "done"} status={t.status} color={color} size={18} onToggle={() => move(t.id, t.status === "done" ? "todo" : "done")} />
                          <Link data-task="" scroll={false} onClick={e => anchorSheet(e.currentTarget)} href={`/tasks/${t.id}?back=${encodeURIComponent(back)}`} className={`min-w-0 flex-1 text-sm leading-snug hover:text-neutral-600 ${t.status === "done" ? "text-neutral-400 line-through" : ""}`} dir="auto">
                            {t.title}
                          </Link>
                          <GripVertical className="h-4 w-4 shrink-0 text-neutral-300 hidden lg:block" />
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 ps-[26px] text-xs text-muted">
                          <select value={t.status} onChange={(e) => move(t.id, e.target.value as TaskStatus)} aria-label="Status"
                            className="min-h-11 cursor-pointer rounded-xl bg-mist px-2 text-xs text-ink">
                            {TASK_STATUSES.map((x) => <option key={x} value={x}>{LABELS[x]}</option>)}
                          </select>

                          {t.due && (
                            <span className={`tabular-nums ${t.status !== "done" && t.due < t0 ? "font-semibold text-brand" : t.due === t0 ? "font-semibold text-ink" : ""}`}>{relDay(t.due)}</span>
                          )}
                        </div>
                      </TaskSurface>
                    </motion.article>
                  ))}
                {!col.length && <p className="rounded-xl border border-dashed border-neutral-200 py-6 text-center text-xs text-neutral-400">Drop tasks here</p>}
              </div>
            </motion.section>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

function TaskSurface({ title, ...props }: React.ComponentPropsWithoutRef<"div"> & { title: string }) {
  const origin = useTaskOrigin(title);
  return <div ref={origin} {...props} />;
}
