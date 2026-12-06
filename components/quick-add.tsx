"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { ArrowRight, CalendarDays, Check, Flag, Folder, Sparkles, User } from "lucide-react";
import { quickAddAction } from "@/app/actions";
import { parseQuickAdd } from "@/lib/quickadd";
import { relDay } from "@/lib/dates";
import { LABELS } from "@/lib/types";

/** Smart quick-add with a live preview of what was understood. */
export function QuickAdd({ projects, projectId, autoFocus }: { projects: { id: string; name: string }[]; projectId?: string; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const p = useMemo(() => parseQuickAdd(text, projects), [text, projects]);

  function submit() {
    if (!text.trim()) return;
    const value = text;
    start(async () => {
      const r = await quickAddAction(value, { projectId });
      if (r.ok) {
        setText("");
        setMsg({ ok: true, text: "Added" });
      } else setMsg({ ok: false, text: r.error ?? "Error" });
      setTimeout(() => setMsg(null), 1800);
      input.current?.focus();
    });
  }

  const chips = [
    p.projectName && !projectId ? { icon: Folder, text: p.projectName } : null,
    p.priority ? { icon: Flag, text: LABELS[p.priority], red: p.priority === "high" } : null,
    p.assignee ? { icon: User, text: LABELS[p.assignee] } : null,
    p.due ? { icon: CalendarDays, text: relDay(p.due) } : null,
  ].filter(Boolean) as { icon: typeof Folder; text: string; red?: boolean }[];

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="relative">
      <div className="group flex items-center gap-2 rounded-2xl border border-line bg-paper px-3 py-2 shadow-soft transition focus-within:border-ink focus-within:ring-4 focus-within:ring-black/5">
        <Sparkles className="h-4 w-4 shrink-0 text-brand" />
        <input
          id="quick-add-input"
          ref={input}
          value={text}
          autoFocus={autoFocus}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a task…  try: Film bot flow #store !high @me tomorrow"
          className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-neutral-400"
          dir="auto"
          aria-label="Quick add a task"
        />
        <button type="submit" disabled={pending || !p.title} className="btn px-3 py-1.5" aria-label="Add task">
          {pending ? <span className="animate-pulse2">…</span> : msg?.ok ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
        </button>
      </div>
      <div className="mt-2 flex min-h-[22px] flex-wrap items-center gap-1.5 px-1">
        {chips.map((c, i) => (
          <span key={i} className={`chip animate-scale-in ${c.red ? "bg-brand/10 text-brand" : "bg-mist text-neutral-700"}`}>
            <c.icon className="h-3 w-3" /> {c.text}
          </span>
        ))}
        {msg && (
          <span className={`chip animate-fade-in ${msg.ok ? "bg-ink text-white" : "bg-brand text-white"}`}>
            {msg.ok && <Check className="h-3 w-3" />} {msg.text}
          </span>
        )}
        {!chips.length && !msg && (
          <span className="text-[11px] text-neutral-400">
            <b className="font-semibold text-neutral-500">#project</b> · <b className="font-semibold text-neutral-500">!high</b> ·{" "}
            <b className="font-semibold text-neutral-500">@claude</b> · <b className="font-semibold text-neutral-500">today / fri / +3d</b>
          </span>
        )}
      </div>
    </form>
  );
}
