"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Bell, CalendarDays, Check, Flag, Folder, Plus, Repeat, User } from "lucide-react";
import { quickAddAction } from "@/app/actions";
import { parseQuickAdd } from "@/lib/quickadd";
import { relDay } from "@/lib/dates";
import { LABELS, WEEKDAYS } from "@/lib/types";
import { EASE_OUT, snap } from "@/lib/motion";
import { Spinner } from "./client";

type Named = { id: string; name: string };
type AreaOpt = Named & { color: string };

const HINTS = ["in:studies", "#project", "!high", "@claude", "fri", "+3d", "14:30", "every:mon,thu"];

/** Quick-add with a live preview of what was understood (area, project, priority, date, repeat). */
export function QuickAdd({ projects, areas, areaId, projectId, autoFocus }: { projects: Named[]; areas: AreaOpt[]; areaId?: string; projectId?: string; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [shake, setShake] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const p = useMemo(() => parseQuickAdd(text, projects, areas), [text, projects, areas]);
  // autoFocus happens before React is ready, so the focus event is missed: read it once on mount
  useEffect(() => { if (document.activeElement === input.current) setFocused(true); }, []);
  const area = areas.find((a) => a.id === (p.areaId ?? (areaId && areaId !== "all" ? areaId : undefined)));

  function submit() {
    if (!p.title) { setShake((n) => n + 1); input.current?.focus(); return; }
    const value = text;
    start(async () => {
      const r = await quickAddAction(value, { projectId, areaId });
      if (r.ok) { setText(""); setMsg({ ok: true, text: "Added" }); }
      else { setMsg({ ok: false, text: r.error ?? "Error" }); setShake((n) => n + 1); }
      setTimeout(() => setMsg(null), 1600);
      input.current?.focus();
    });
  }

  const chips = [
    area && text ? { k: "a", text: area.name, color: area.color } : null,
    p.projectName && !projectId ? { k: "p", icon: Folder, text: p.projectName } : null,
    p.priority ? { k: "!", icon: Flag, text: LABELS[p.priority], red: p.priority === "high" } : null,
    p.assignee ? { k: "@", icon: User, text: LABELS[p.assignee] } : null,
    p.due ? { k: "d", icon: CalendarDays, text: relDay(p.due) } : null,
    p.remindAt ? { k: "t", icon: Bell, text: p.remindAt } : null,
    p.repeat ? { k: "r", icon: Repeat, text: p.repeat.days?.length ? p.repeat.days.map((d) => WEEKDAYS[d]).join(" ") : LABELS[p.repeat.freq] } : null,
  ].filter(Boolean) as { k: string; icon?: typeof Folder; text: string; red?: boolean; color?: string }[];
  const showRow = chips.length > 0 || !!msg || (focused && !text);
  const ready = !!p.title;

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="relative">
      <motion.div
        key={shake}
        animate={shake ? { x: [0, -6, 6, -3, 3, 0] } : {}}
        transition={{ duration: 0.32, ease: EASE_OUT }}
        className={`flex items-center gap-2.5 rounded-xl border bg-paper py-1.5 pl-3 pr-1.5 transition-[border-color,box-shadow] duration-160 ease-out ${focused ? "border-neutral-400 shadow-[0_0_0_4px_rgba(10,10,10,.05)]" : "border-line shadow-soft hover:border-neutral-300"}`}
      >
        <Plus className={`h-4 w-4 shrink-0 transition-colors duration-160 ${focused ? "text-ink" : "text-neutral-400"}`} strokeWidth={2.2} />
        <input
          id="quick-add-input"
          ref={input}
          value={text}
          autoFocus={autoFocus}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Add a task"
          className="min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-neutral-400 focus-visible:outline-none"
          dir="auto"
          aria-label="Quick add a task"
          enterKeyHint="send"
        />
        {!focused && !text && <span className="kbd mr-1.5 hidden sm:inline-flex">N</span>}
        <motion.button type="submit" disabled={pending} aria-label="Add task"
          initial={false} animate={{ opacity: ready || pending || msg?.ok ? 1 : 0.35, scale: ready ? 1 : 0.92 }} transition={snap}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-white active:scale-95">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={pending ? "p" : msg?.ok ? "ok" : "go"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.12 }}>
              {pending ? <Spinner className="h-4 w-4" /> : msg?.ok ? <Check className="h-4 w-4" strokeWidth={2.6} /> : <ArrowUp className="h-4 w-4" strokeWidth={2.4} />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </motion.div>
      <AnimatePresence initial={false}>
        {showRow && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: EASE_OUT }} className="overflow-hidden">
            <div className="flex min-h-[30px] flex-wrap items-center gap-1.5 px-1 pt-2">
              <AnimatePresence mode="popLayout" initial={false}>
                {chips.map((c) => (
                  <motion.span key={c.k + c.text} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}
                    transition={snap}
                    className={`chip py-1 ${c.red ? "bg-brand/[.08] text-brand" : "bg-mist text-neutral-700"}`}>
                    {c.color ? <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} /> : c.icon && <c.icon className="h-3 w-3" />} {c.text}
                  </motion.span>
                ))}
                {msg && (
                  <motion.span key="msg" layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={snap}
                    className={`chip py-1 ${msg.ok ? "bg-ink text-white" : "bg-brand text-white"}`}>
                    {msg.ok && <Check className="h-3 w-3" />} {msg.text}
                  </motion.span>
                )}
                {!chips.length && !msg && (
                  <motion.span key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-neutral-400">
                    Shortcuts:
                    {HINTS.map((h) => <code key={h} className="font-mono text-neutral-500">{h}</code>)}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
