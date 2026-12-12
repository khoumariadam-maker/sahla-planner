"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Bell, CalendarDays, Check, Flag, Folder, Layers, Plus, X } from "lucide-react";
import { createTaskAction, undoAddAction } from "@/app/actions";
import { parseQuickAdd } from "@/lib/quickadd";
import { addDays, relDay, today, weekday } from "@/lib/dates";
import { LABELS, type Priority } from "@/lib/types";
import { EASE_OUT, snap } from "@/lib/motion";
import { Spinner } from "./client";
import { toast } from "./toast";

export type ComposerProject = { id: string; name: string; areaId?: string };
export type ComposerArea = { id: string; name: string; color?: string };
type Field = "due" | "areaId" | "priority" | "remindAt" | "projectId";
type Panel = "date" | "area" | "priority" | "time" | "project" | null;

const SYNTAX: [string, string][] = [
  ["in:studies", "Area"], ["#project", "Project"], ["!high", "Priority"], ["@claude", "Who"],
  ["fri · +3d · 10/12", "Date"], ["14:30", "Reminder"], ["every:mon,thu", "Repeat"],
];

/** Next given weekday (0 = Sunday), today counts when `incl`. */
function nextDay(d: number, incl = false): string {
  const t = today();
  let n = (d - weekday(t) + 7) % 7;
  if (n === 0 && !incl) n = 7;
  return addDays(t, n);
}

/**
 * Task composer. Type a title; set date, area, priority, reminder and project with the buttons (or the typed
 * shortcuts). Enter adds it at once: the field clears immediately and the task is saved in the background,
 * then a toast says where it went (with Undo).
 */
export function Composer({ variant = "inline", projects, areas, areaId, projectId, defaultDue, autoFocus, onDone }: {
  variant?: "inline" | "sheet"; projects: ComposerProject[]; areas: ComposerArea[]; areaId?: string; projectId?: string;
  defaultDue?: "today"; autoFocus?: boolean; onDone?: () => void;
}) {
  const baseArea = areaId && areaId !== "all" ? areaId : areas[0]?.id ?? "sahla";
  const fresh = () => ({ due: defaultDue === "today" ? today() : null as string | null, priority: "medium" as Priority, remindAt: null as string | null });
  const [text, setText] = useState("");
  const [pick, setPick] = useState({ areaId: baseArea, projectId: projectId ?? (null as string | null), ...fresh() });
  const [explicit, setExplicit] = useState<Set<Field>>(new Set());
  const [panel, setPanel] = useState<Panel>(null);
  const [help, setHelp] = useState(false);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(0);
  const [shake, setShake] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLFormElement>(null);
  const dateInput = useRef<HTMLInputElement>(null);

  useEffect(() => { if (document.activeElement === input.current) setActive(true); }, []);
  useEffect(() => { setPick((p) => ({ ...p, areaId: baseArea })); }, [baseArea]);

  // typed shortcuts win, unless the field was set with a button afterwards
  const parsed = useMemo(() => parseQuickAdd(text, projects, areas), [text, projects, areas]);
  const choose = <K extends Field>(k: K, v: (typeof pick)[K]) => { setPick((p) => ({ ...p, [k]: v })); setExplicit((s) => new Set(s).add(k)); };
  const eff = {
    projectId: explicit.has("projectId") ? pick.projectId : parsed.projectId ?? pick.projectId,
    due: explicit.has("due") ? pick.due : parsed.due ?? pick.due,
    priority: (explicit.has("priority") ? pick.priority : parsed.priority ?? pick.priority) as Priority,
    remindAt: explicit.has("remindAt") ? pick.remindAt : parsed.remindAt ?? pick.remindAt,
    areaId: explicit.has("areaId") ? pick.areaId : parsed.areaId ?? pick.areaId,
  };
  const project = projects.find((p) => p.id === eff.projectId);
  const areaIdEff = project?.areaId ?? eff.areaId; // a project decides its tasks' area
  const area = areas.find((a) => a.id === areaIdEff);
  const dueShown = eff.due ?? (eff.remindAt ? (eff.remindAt >= new Date(Date.now() + 3600_000).toISOString().slice(11, 16) ? today() : addDays(today(), 1)) : null);
  const open = variant === "sheet" || active || !!text || panel !== null;

  function submit() {
    if (!parsed.title) { setShake((n) => n + 1); input.current?.focus(); return; }
    const payload = { title: parsed.title, areaId: areaIdEff, due: eff.due, priority: eff.priority, remindAt: eff.remindAt, projectId: eff.projectId ?? null, assignee: parsed.assignee, repeat: parsed.repeat ?? null };
    const raw = text;
    // optimistic: clear at once, keep area + project for the next one
    setText(""); setPanel(null); setHelp(false);
    setPick((p) => ({ ...p, ...fresh() }));
    setExplicit((s) => new Set(Array.from(s).filter((k) => k === "areaId" || k === "projectId")));
    setBusy((b) => b + 1);
    input.current?.focus();
    onDone?.();
    createTaskAction(payload)
      .then((r) => {
        if (!r.ok || !r.id) { setText((t) => t || raw); toast(r.error ?? "Could not add the task", { error: true }); return; }
        const where = [r.due ? relDay(r.due) : "No date", areas.find((a) => a.id === r.areaId)?.name].filter(Boolean).join(" · ");
        const id = r.id;
        toast(`Added · ${where}`, { undo: () => undoAddAction(id).then(() => toast("Removed")) });
      })
      .catch(() => { setText((t) => t || raw); toast("No connection. Try again.", { error: true }); })
      .finally(() => setBusy((b) => b - 1));
  }

  const toggle = (p: Panel) => setPanel((x) => (x === p ? null : p));
  const big = variant === "sheet";
  const projectsHere = projects.filter((p) => !p.areaId || p.areaId === areaIdEff);

  return (
    <form ref={box} onSubmit={(e) => { e.preventDefault(); submit(); }} className="relative"
      onFocus={() => setActive(true)}
      onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) { setActive(false); setHelp(false); if (!text) setPanel(null); } }}
      onKeyDown={(e) => { if (e.key === "Escape") { if (panel || help) { e.stopPropagation(); setPanel(null); setHelp(false); } } }}>
      <motion.div key={shake} animate={shake ? { x: [0, -6, 6, -3, 3, 0] } : {}} transition={{ duration: 0.32, ease: EASE_OUT }}
        className={big ? "" : `rounded-xl border bg-paper transition-[border-color,box-shadow] duration-160 ease-out ${active ? "border-neutral-400 shadow-[0_0_0_4px_rgba(10,10,10,.05)]" : "border-line shadow-soft hover:border-neutral-300"}`}>
        <div className={`flex items-center gap-2.5 ${big ? "" : "py-1.5 pl-3 pr-1.5"}`}>
          {!big && <Plus className={`h-4 w-4 shrink-0 transition-colors duration-160 ${active ? "text-ink" : "text-neutral-400"}`} strokeWidth={2.2} />}
          <input id={big ? "composer-sheet-input" : "quick-add-input"} ref={input} value={text} autoFocus={autoFocus} onChange={(e) => setText(e.target.value)}
            placeholder={big ? "What needs doing?" : "Add a task"} dir="auto" aria-label="New task" enterKeyHint="done" autoComplete="off"
            className={`min-w-0 flex-1 bg-transparent outline-none placeholder:text-neutral-400 focus-visible:outline-none ${big ? "py-2 text-lg font-medium" : "py-1.5 text-sm"}`} />
          {!text && (
            <button type="button" onClick={() => setHelp((h) => !h)} aria-label="Shortcuts" aria-expanded={help}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold transition-colors duration-160 ${help ? "bg-mist text-ink" : "text-neutral-400 hover:bg-mist hover:text-ink"}`}>?</button>
          )}
          <motion.button type="submit" aria-label="Add task" initial={false}
            animate={{ opacity: parsed.title ? 1 : 0.35, scale: parsed.title ? 1 : 0.92 }} transition={snap}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-white active:scale-95">
            {busy > 0 && !parsed.title ? <Spinner className="h-4 w-4" /> : <ArrowUp className="h-4 w-4" strokeWidth={2.4} />}
          </motion.button>
        </div>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT }} className="overflow-hidden">
              <div className={`flex flex-wrap gap-1.5 ${big ? "pt-3" : "border-t border-line px-2 py-2"}`}>
                <Pick icon={CalendarDays} label={dueShown ? relDay(dueShown) : "Date"} on={!!dueShown} open={panel === "date"} onClick={() => toggle("date")} />
                <Pick icon={Layers} label={area?.name ?? "Area"} on open={panel === "area"} onClick={() => toggle("area")} />
                <Pick icon={Flag} label={eff.priority === "medium" ? "Priority" : LABELS[eff.priority]} on={eff.priority !== "medium"} red={eff.priority === "high"} open={panel === "priority"} onClick={() => toggle("priority")} />
                <Pick icon={Bell} label={eff.remindAt ?? "Reminder"} on={!!eff.remindAt} open={panel === "time"} onClick={() => toggle("time")} />
                <Pick icon={Folder} label={project?.name ?? "Project"} on={!!project} open={panel === "project"} onClick={() => toggle("project")} />
              </div>
              <AnimatePresence initial={false} mode="wait">
                {panel && (
                  <motion.div key={panel} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4, transition: { duration: 0.1 } }}
                    transition={{ duration: 0.18, ease: EASE_OUT }} className={big ? "pt-3" : "px-2 pb-2.5"}>
                    <div className="flex flex-wrap gap-1.5">
                      {panel === "date" && (
                        <>
                          {[["Today", today()], ["Tomorrow", addDays(today(), 1)], ["This weekend", nextDay(5, true)], ["Next week", nextDay(0)]].map(([l, d]) => (
                            <Opt key={l} on={eff.due === d} onClick={() => { choose("due", d); setPanel(null); }}>{l}<span className="ms-1.5 text-neutral-400">{relDay(d) === l ? "" : relDay(d)}</span></Opt>
                          ))}
                          <span className="relative inline-flex">
                            <Opt on={!!eff.due && ![today(), addDays(today(), 1), nextDay(5, true), nextDay(0)].includes(eff.due)}
                              onClick={() => { const el = dateInput.current; if (!el) return; try { el.showPicker(); } catch { el.focus(); } }}>
                              {eff.due && ![today(), addDays(today(), 1), nextDay(5, true), nextDay(0)].includes(eff.due) ? relDay(eff.due) : "Pick a date…"}
                            </Opt>
                            <input ref={dateInput} type="date" aria-label="Pick a date" tabIndex={-1} className="pointer-events-none absolute inset-0 opacity-0" min={today()}
                              onChange={(e) => { if (e.target.value) { choose("due", e.target.value); setPanel(null); } }} />
                          </span>
                          {eff.due && <Opt onClick={() => { choose("due", null); setPanel(null); }}><X className="h-3 w-3" /> No date</Opt>}
                        </>
                      )}
                      {panel === "area" && areas.map((a) => (
                        <Opt key={a.id} on={areaIdEff === a.id} onClick={() => { choose("areaId", a.id); if (project?.areaId && project.areaId !== a.id) choose("projectId", null); setPanel(null); }}>{a.name}</Opt>
                      ))}
                      {panel === "priority" && (["high", "medium", "low"] as Priority[]).map((p) => (
                        <Opt key={p} on={eff.priority === p} onClick={() => { choose("priority", p); setPanel(null); }}>
                          <Flag className={`h-3 w-3 ${p === "high" ? "text-brand" : p === "low" ? "text-neutral-300" : ""}`} /> {LABELS[p]}
                        </Opt>
                      ))}
                      {panel === "time" && (
                        <>
                          {["09:00", "12:00", "15:00", "18:00", "21:00"].map((t) => (
                            <Opt key={t} on={eff.remindAt === t} onClick={() => { choose("remindAt", t); setPanel(null); }}><span className="tabular-nums">{t}</span></Opt>
                          ))}
                          <input type="time" aria-label="Reminder time" defaultValue={eff.remindAt ?? ""}
                            onChange={(e) => { if (/^\d{2}:\d{2}$/.test(e.target.value)) choose("remindAt", e.target.value); }}
                            className="input w-[8.5rem] py-1 text-xs tabular-nums" />
                          {eff.remindAt && <Opt onClick={() => { choose("remindAt", null); setPanel(null); }}><X className="h-3 w-3" /> No reminder</Opt>}
                        </>
                      )}
                      {panel === "project" && (
                        <>
                          {projectsHere.length === 0 && <span className="px-1 py-1 text-xs text-muted">No projects in {area?.name ?? "this area"}</span>}
                          {projectsHere.map((p) => (
                            <Opt key={p.id} on={eff.projectId === p.id} onClick={() => { choose("projectId", p.id); setPanel(null); }}>{p.name}</Opt>
                          ))}
                          {project && <Opt onClick={() => { choose("projectId", null); setPanel(null); }}><X className="h-3 w-3" /> No project</Opt>}
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {help && !text && (
          <motion.div initial={{ opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="absolute right-0 top-[calc(100%+6px)] z-30 w-64 origin-top-right rounded-xl bg-paper p-2 shadow-pop">
            <p className="px-2 pb-1 pt-0.5 text-[11px] text-muted">Or type them:</p>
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
    </form>
  );
}

function Pick({ icon: Icon, label, on, open, red, onClick }: { icon: typeof Flag; label: string; on?: boolean; open?: boolean; red?: boolean; onClick: () => void }) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.95 }} transition={snap} onClick={onClick} aria-expanded={open}
      className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors duration-160 ${
        open ? "bg-ink text-white" : on ? `bg-mist ${red ? "text-brand" : "text-ink"}` : "text-neutral-500 hover:bg-mist hover:text-ink"}`}>
      <Icon className="h-3.5 w-3.5" /> <span className="max-w-[9rem] truncate">{label}</span>
    </motion.button>
  );
}

function Opt({ on, onClick, children }: { on?: boolean; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium ring-1 ring-inset transition-colors duration-160 ${
        on ? "bg-ink text-white ring-ink" : "bg-paper text-neutral-700 ring-line hover:bg-mist"}`}>
      {on && <Check className="h-3 w-3" />}{children}
    </button>
  );
}

/** Kept name for existing pages: the inline composer. */
export function QuickAdd(props: Omit<Parameters<typeof Composer>[0], "variant">) {
  return <Composer variant="inline" {...props} />;
}
