"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight, Bot, CalendarCheck, ChartLine, CircleCheck, FileText, FolderKanban, Goal, LayoutDashboard, NotebookPen, Plus, Repeat, Search,
  Send, Settings, SquareCheckBig, Sunrise,
} from "lucide-react";
import { quickAddAction } from "@/app/actions";

type Item = { kind: string; label: string; hint?: string; href?: string; icon: typeof Search; run?: () => void };

const PAGES: Item[] = [
  { kind: "Go to", label: "Today", href: "/today", icon: Sunrise, hint: "G Y" },
  { kind: "Go to", label: "Dashboard", href: "/", icon: LayoutDashboard, hint: "G D" },
  { kind: "Go to", label: "Tasks", href: "/tasks", icon: SquareCheckBig, hint: "G T" },
  { kind: "Go to", label: "Projects", href: "/projects", icon: FolderKanban, hint: "G P" },
  { kind: "Go to", label: "Plans & notes", href: "/docs", icon: FileText, hint: "G N" },
  { kind: "Go to", label: "Habits", href: "/habits", icon: Repeat, hint: "G H" },
  { kind: "Go to", label: "Goals", href: "/goals", icon: Goal, hint: "G G" },
  { kind: "Go to", label: "Weekly review", href: "/review", icon: CalendarCheck, hint: "G R" },
  { kind: "Go to", label: "Daily log", href: "/log", icon: NotebookPen, hint: "G L" },
  { kind: "Go to", label: "Metrics", href: "/metrics", icon: ChartLine, hint: "G M" },
  { kind: "Go to", label: "Settings", href: "/settings", icon: Settings, hint: "G S" },
  { kind: "Go to", label: "Telegram bot", href: "/telegram", icon: Send },
  { kind: "Go to", label: "Connect Claude", href: "/connect", icon: Bot },
  { kind: "Create", label: "New plan / note", href: "/docs/new", icon: Plus },
];
const SHORT: Record<string, string> = { y: "/today", d: "/", t: "/tasks", p: "/projects", n: "/docs", h: "/habits", g: "/goals", r: "/review", l: "/log", m: "/metrics", s: "/settings" };

export function CommandPalette({
  projects, tasks, docs, areaId,
}: {
  projects: { id: string; name: string }[];
  tasks: { id: string; title: string }[];
  docs: { id: string; title: string }[];
  areaId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [pending, start] = useTransition();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const gPressed = useRef(0);

  useEffect(() => {
    const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      if (e.key === "Escape") setOpen(false);
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "/") { e.preventDefault(); setOpen(true); }
      if (e.key === "n") {
        const qa = document.getElementById("quick-add-input");
        if (qa) { e.preventDefault(); qa.focus(); } else { e.preventDefault(); setOpen(true); }
      }
      if (Date.now() - gPressed.current < 900 && SHORT[e.key]) { router.push(SHORT[e.key]); gPressed.current = 0; return; }
      if (e.key === "g") { gPressed.current = Date.now(); return; }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-palette", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("open-palette", onOpen); };
  }, [router]);

  useEffect(() => {
    if (open) { setQ(""); setSel(0); setTimeout(() => input.current?.focus(), 10); }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const s = q.trim().toLowerCase();
    const match = (t: string) => !s || t.toLowerCase().includes(s);
    const list: Item[] = [];
    list.push(...PAGES.filter((p) => match(p.label)));
    list.push(...projects.filter((p) => match(p.name)).slice(0, 6).map((p) => ({ kind: "Project", label: p.name, href: `/projects/${p.id}`, icon: FolderKanban })));
    if (s) {
      list.push(...tasks.filter((t) => match(t.title)).slice(0, 8).map((t) => ({ kind: "Task", label: t.title, href: `/tasks/${t.id}`, icon: CircleCheck })));
      list.push(...docs.filter((d) => match(d.title)).slice(0, 5).map((d) => ({ kind: "Note", label: d.title, href: `/docs/${d.id}`, icon: FileText })));
      // "add task" comes first only when nothing matches; otherwise it's the last option
      const add: Item = {
        kind: "Create", label: `Add task: “${q.trim()}”`, icon: Plus, hint: list.length ? "task" : "↵",
        run: () => start(async () => { await quickAddAction(q.trim(), { areaId }); setOpen(false); router.refresh(); }),
      };
      if (list.length) list.push(add); else list.unshift(add);
    }
    return list;
  }, [q, projects, tasks, docs, router, areaId]);

  useEffect(() => setSel(0), [q]);

  function choose(it: Item | undefined) {
    if (!it) return;
    if (it.run) return it.run();
    setOpen(false);
    if (it.href) router.push(it.href);
  }

  return (
    <AnimatePresence>
    {open && (
    <motion.div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/30 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={() => setOpen(false)}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
      <motion.div className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-paper shadow-lift" onMouseDown={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.95, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: -6 }} transition={{ type: "spring", stiffness: 500, damping: 34 }}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-4 w-4 text-muted" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
              if (e.key === "Enter") { e.preventDefault(); choose(items[sel]); }
            }}
            placeholder="Search or type a task to add…"
            className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-neutral-400"
            dir="auto"
          />
          {pending ? <span className="text-xs text-muted animate-pulse2">Adding…</span> : <span className="kbd">Esc</span>}
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {items.map((it, i) => (
            <li key={it.kind + it.label + i}>
              <button
                onMouseEnter={() => setSel(i)}
                onClick={() => choose(it)}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm ${i === sel ? "text-white" : "text-ink"}`}
              >
                {i === sel && <motion.span layoutId="palette-sel" className="absolute inset-0 -z-0 rounded-xl bg-ink" transition={{ type: "spring", stiffness: 600, damping: 40 }} />}
                <it.icon className={`relative h-4 w-4 shrink-0 ${i === sel ? "text-white" : "text-muted"}`} />
                <span className="relative min-w-0 flex-1 truncate" dir="auto">{it.label}</span>
                <span className={`relative text-[11px] ${i === sel ? "text-white/60" : "text-muted"}`}>{it.hint ?? it.kind}</span>
                {i === sel && <ArrowRight className="relative h-3.5 w-3.5" />}
              </button>
            </li>
          ))}
          {!items.length && <li className="px-3 py-6 text-center text-sm text-muted">Nothing found</li>}
        </ul>
        <div className="flex items-center gap-3 border-t border-line bg-mist/60 px-4 py-2 text-[11px] text-muted">
          <span><span className="kbd">↑</span> <span className="kbd">↓</span> move</span>
          <span><span className="kbd">↵</span> open</span>
          <span><span className="kbd">N</span> new task</span>
          <span className="hidden sm:inline"><span className="kbd">G</span> then <span className="kbd">Y</span> today</span>
        </div>
      </motion.div>
    </motion.div>
    )}
    </AnimatePresence>
  );
}

export function PaletteButton({ className = "" }: { className?: string }) {
  return (
    <button
      onClick={() => window.dispatchEvent(new Event("open-palette"))}
      className={`flex items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2 text-sm text-muted transition hover:border-neutral-300 hover:text-ink ${className}`}
    >
      <Search className="h-4 w-4" />
      <span className="flex-1 text-start">Search…</span>
      <span className="kbd">Ctrl K</span>
    </button>
  );
}
