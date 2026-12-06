"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarDays, Check, Flag, Folder, Layers, Repeat, Sparkles, User } from "lucide-react";
import { quickAddAction } from "@/app/actions";
import { parseQuickAdd } from "@/lib/quickadd";
import { relDay } from "@/lib/dates";
import { LABELS, WEEKDAYS } from "@/lib/types";

type Named = { id: string; name: string };
type AreaOpt = Named & { color: string };

/** Smart quick-add with a live, animated preview of what was understood. */
export function QuickAdd({ projects, areas, areaId, projectId, autoFocus }: { projects: Named[]; areas: AreaOpt[]; areaId?: string; projectId?: string; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [shake, setShake] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const p = useMemo(() => parseQuickAdd(text, projects, areas), [text, projects, areas]);
  const area = areas.find((a) => a.id === (p.areaId ?? (areaId && areaId !== "all" ? areaId : undefined)));

  function submit() {
    if (!p.title) { setShake((n) => n + 1); return; }
    const value = text;
    start(async () => {
      const r = await quickAddAction(value, { projectId, areaId });
      if (r.ok) { setText(""); setMsg({ ok: true, text: "Added" }); }
      else { setMsg({ ok: false, text: r.error ?? "Error" }); setShake((n) => n + 1); }
      setTimeout(() => setMsg(null), 1800);
      input.current?.focus();
    });
  }

  const chips = [
    area && text ? { k: "a", icon: Layers, text: area.name, color: area.color } : null,
    p.projectName && !projectId ? { k: "p", icon: Folder, text: p.projectName } : null,
    p.priority ? { k: "!", icon: Flag, text: LABELS[p.priority], red: p.priority === "high" } : null,
    p.assignee ? { k: "@", icon: User, text: LABELS[p.assignee] } : null,
    p.due ? { k: "d", icon: CalendarDays, text: relDay(p.due) } : null,
    p.repeat ? { k: "r", icon: Repeat, text: p.repeat.days?.length ? p.repeat.days.map((d) => WEEKDAYS[d]).join(" ") : LABELS[p.repeat.freq] } : null,
  ].filter(Boolean) as { k: string; icon: typeof Folder; text: string; red?: boolean; color?: string }[];

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="relative">
      <motion.div
        key={shake}
        animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : {}}
        transition={{ duration: 0.35 }}
        className="group flex items-center gap-2 rounded-2xl border border-line bg-paper px-3 py-2 shadow-soft transition-[border-color,box-shadow] focus-within:border-ink focus-within:ring-4 focus-within:ring-black/5"
      >
        <motion.span animate={text ? { rotate: [0, 20, -10, 0], scale: [1, 1.2, 1] } : {}} transition={{ duration: 0.5 }}>
          <Sparkles className="h-4 w-4 shrink-0" style={{ color: area?.color ?? "#E10600" }} />
        </motion.span>
        <input
          id="quick-add-input"
          ref={input}
          value={text}
          autoFocus={autoFocus}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a task…  try: Revise chapter 3 in:studies !high fri"
          className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-neutral-400"
          dir="auto"
          aria-label="Quick add a task"
        />
        <motion.button whileTap={{ scale: 0.9 }} type="submit" disabled={pending} className="btn px-3 py-1.5" aria-label="Add task"
          style={area && p.title ? { background: area.color } : undefined}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={pending ? "p" : msg?.ok ? "ok" : "go"} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.12 }}>
              {pending ? <span className="block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : msg?.ok ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </motion.div>
      <div className="mt-2 flex min-h-[22px] flex-wrap items-center gap-1.5 px-1">
        <AnimatePresence mode="popLayout">
          {chips.map((c) => (
            <motion.span key={c.k + c.text} layout initial={{ opacity: 0, scale: 0.6, y: 4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6 }}
              transition={{ type: "spring", stiffness: 600, damping: 30 }}
              className={`chip ${c.red ? "bg-brand/10 text-brand" : c.color ? "" : "bg-mist text-neutral-700"}`}
              style={c.color ? { background: `${c.color}18`, color: c.color } : undefined}>
              <c.icon className="h-3 w-3" /> {c.text}
            </motion.span>
          ))}
          {msg && (
            <motion.span key="msg" layout initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className={`chip ${msg.ok ? "bg-ink text-white" : "bg-brand text-white"}`}>
              {msg.ok && <Check className="h-3 w-3" />} {msg.text}
            </motion.span>
          )}
          {!chips.length && !msg && (
            <motion.span key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[11px] text-neutral-400">
              <b className="font-semibold text-neutral-500">in:studies</b> · <b className="font-semibold text-neutral-500">#project</b> · <b className="font-semibold text-neutral-500">!high</b> ·{" "}
              <b className="font-semibold text-neutral-500">@claude</b> · <b className="font-semibold text-neutral-500">fri / +3d</b> · <b className="font-semibold text-neutral-500">every:mon,thu</b>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}
