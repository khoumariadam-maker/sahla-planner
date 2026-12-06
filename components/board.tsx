"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { GripVertical } from "lucide-react";
import { moveTaskAction } from "@/app/actions";
import { DoneCheckbox } from "./client";
import { relDay, today } from "@/lib/dates";
import { LABELS, TASK_STATUSES, type Task, type TaskStatus } from "@/lib/types";

const COL_DOT: Record<TaskStatus, string> = { todo: "bg-neutral-300", doing: "bg-ink", blocked: "bg-brand", done: "bg-neutral-400" };

/** Kanban board with drag & drop (desktop) and a status menu on each card (phone). Optimistic. */
export function Board({ tasks: initial, back }: { tasks: Task[]; back: string }) {
  const [tasks, setTasks] = useState(initial);
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);
  const [, start] = useTransition();
  useEffect(() => setTasks(initial), [initial]);

  const move = (id: string, status: TaskStatus) => {
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, status } : t)));
    start(() => moveTaskAction(id, status));
  };
  const t0 = today();

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TASK_STATUSES.map((s) => {
        const col = tasks.filter((t) => t.status === s);
        return (
          <section
            key={s}
            onDragOver={(e) => { e.preventDefault(); setOver(s); }}
            onDragLeave={() => setOver((o) => (o === s ? null : o))}
            onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (id) move(id, s); setOver(null); setDrag(null); }}
            className={`min-h-[160px] rounded-2xl border-2 border-dashed p-3 transition duration-200 ${over === s ? "border-ink bg-paper" : "border-transparent bg-mist"}`}
          >
            <h2 className="mb-3 flex items-center gap-2 px-1 text-sm font-bold">
              <span className={`h-2 w-2 rounded-full ${COL_DOT[s]}`} /> {LABELS[s]}
              <span className="ms-auto rounded-full bg-paper px-2 py-0.5 text-[11px] text-muted">{col.length}</span>
            </h2>
            <div className="space-y-2">
              {col.map((t) => (
                <article
                  key={t.id}
                  draggable
                  onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; setDrag(t.id); }}
                  onDragEnd={() => { setDrag(null); setOver(null); }}
                  className={`group animate-fade-up cursor-grab rounded-xl border border-line bg-paper p-3 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-lift active:cursor-grabbing ${drag === t.id ? "rotate-1 opacity-50" : ""}`}
                >
                  <div className="flex items-start gap-2">
                    <DoneCheckbox id={t.id} done={t.status === "done"} />
                    <Link href={`/tasks/${t.id}?back=${encodeURIComponent(back)}`} className={`min-w-0 flex-1 text-sm font-medium leading-snug hover:underline ${t.status === "done" ? "text-muted line-through" : ""}`} dir="auto">
                      {t.title}
                    </Link>
                    <GripVertical className="h-4 w-4 shrink-0 text-neutral-300 opacity-0 transition group-hover:opacity-100" />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 ps-[30px]">
                    <select
                      value={t.status}
                      onChange={(e) => move(t.id, e.target.value as TaskStatus)}
                      aria-label="Status"
                      className="chip cursor-pointer appearance-none border-0 bg-mist py-1 text-neutral-700 md:hidden"
                    >
                      {TASK_STATUSES.map((x) => <option key={x} value={x}>{LABELS[x]}</option>)}
                    </select>
                    <span className="chip bg-paper text-neutral-600 ring-1 ring-line">{LABELS[t.assignee]}</span>
                    {t.priority === "high" && <span className="chip bg-brand/10 text-brand">High</span>}
                    {t.due && (
                      <span className={`chip ${t.status !== "done" && t.due < t0 ? "bg-brand text-white" : t.due === t0 ? "bg-ink text-white" : "bg-mist text-neutral-700"}`}>
                        {relDay(t.due)}
                      </span>
                    )}
                  </div>
                </article>
              ))}
              {!col.length && <p className="py-6 text-center text-xs text-neutral-400">Drop tasks here</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
