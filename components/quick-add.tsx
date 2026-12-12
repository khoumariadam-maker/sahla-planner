"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Bell, CalendarDays, Check, Flag, Folder, Layers, Plus, Repeat, User } from "lucide-react";
import { quickAddAction, undoAddAction } from "@/app/actions";
import { toast } from "./toast";
import { parseQuickAdd } from "@/lib/quickadd";
import { relDay } from "@/lib/dates";
import { LABELS, WEEKDAYS } from "@/lib/types";
import { EASE_OUT, snap } from "@/lib/motion";
import { Spinner } from "./client";

type Named = { id: string; name: string };
type AreaOpt = Named & { color: string };

const SYNTAX: [string, string][] = [
  ["in:studies", "Area"], ["#project", "Project"], ["!high", "Priority"], ["@claude", "Who"],
  ["fri · +3d · 10/12", "Date"], ["14:30", "Phone reminder"], ["every:mon,thu", "Repeat"],
];

/** Quick-add with a live preview of what was understood (area, project, priority, date, repeat). */
export function QuickAdd({ projects, areas, areaId, projectId, autoFocus }: { projects: Named[]; areas: AreaOpt[]; areaId?: string; projectId?: string; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [shake, setShake] = useState(0);
  const [help, setHelp] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const p = useMemo(() => parseQuickAdd(text, projects, areas), [text, projects, areas]);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!help) return;
    const close = (e: MouseEvent) => { if (!form.current?.contains(e.target as Node)) setHelp(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [help]);
  // autoFocus happens before React is ready, so the focus event is missed: read it once on mount
  useEffect(() => { if (document.activeElement === input.current) setFocused(true); }, []);
  const area = areas.find((a) => a.id === (p.areaId ?? (areaId && areaId !== "all" ? areaId : undefined)));

  function submit() {
    if (!p.title) { setShake((n) => n + 1); input.current?.focus(); return; }
    const value = text;
    start(async () => {
      const r = await quickAddAction(value, { projectId, areaId });
      if (r.ok) {
        setText(""); setMsg({ ok: true, text: "" });
        const id = r.id;
        toast("Task added", id ? { undo: () => undoAddAction(id).then(() => toast("Removed")) } : {});
      } else { setMsg({ ok: false, text: r.error ?? "Error" }); setShake((n) => n + 1); }
      setTimeout(() => setMsg(null), 1600);
      input.current?.focus();
    });
  }

  const chips = [
    area && text ? { k: "a", icon: Layers, text: area.name } : null,
    p.projectName && !projectId ? { k: "p", icon: Folder, text: p.projectName } : null,
    p.priority ? { k: "!", icon: Flag, text: LABELS[p.priority], red: p.priority === "high" } : null,
    p.assignee ? { k: "@", icon: User, text: LABELS[p.assignee] } : null,
    p.due ? { k: "d", icon: CalendarDays, text: relDay(p.due) } : null,
    p.remindAt ? { k: "t", icon: Bell, text: p.remindAt } : null,
    p.repeat ? { k: "r", icon: Repeat, text: p.repeat.days?.length ? p.repeat.days.map((d) => WEEKDAYS[d]).join(" ") : LABELS[p.repeat.freq] } : null,
  ].filter(Boolean) as { k: string; icon?: typeof Folder; text: string; red?: boolean }[];
  const showRow = chips.length > 0 || (!!msg && !msg.ok);
  const ready = !!p.title;

  return (
    <form ref={form} onSubmit={(e) => { e.preventDefault(); submit(); }} className="relative">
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
          onKeyDown={(e) => { if (e.key === "Escape") setHelp(false); }}
          placeholder="Add a task"
          className="min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-neutral-400 focus-visible:outline-none"
          dir="auto"
          aria-label="Quick add a task"
          enterKeyHint="send"
        />
        {!text && (
          <button type="button" onClick={() => setHelp((h) => !h)} aria-label="Shortcuts" aria-expanded={help}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold transition-colors duration-160 ${help ? "bg-mist text-ink" : "text-neutral-400 hover:bg-mist hover:text-ink"}`}>?</button>
        )}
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
      <AnimatePresence>
        {help && !text && (
          <motion.div initial={{ opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="absolute right-0 top-[calc(100%+6px)] z-20 w-64 origin-top-right rounded-xl bg-paper p-2 shadow-pop">
            <ul className="text-xs">
              {SYNTAX.map(([code, what]) => (
                <li key={code} className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5">
                  <code className="font-mono text-ink">{code}</code><span className="text-muted">{what}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {showRow && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: EASE_OUT }} className="overflow-hidden">
            <div className="flex min-h-[30px] flex-wrap items-center gap-1.5 px-1 pt-2">
              <AnimatePresence mode="popLayout" initial={false}>
                {chips.map((c) => (
                  <motion.span key={c.k + c.text} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}
                    transition={snap}
                    className={`chip py-1 ${c.red ? "bg-brand/[.08] text-brand" : "bg-mist text-neutral-700"}`}>
                    {c.icon && <c.icon className="h-3 w-3" />} {c.text}
                  </motion.span>
                ))}
                {msg && !msg.ok && (
                  <motion.span key="msg" layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={snap}
                    className="chip bg-brand py-1 text-white">{msg.text}</motion.span>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
