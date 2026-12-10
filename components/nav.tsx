"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot, CalendarCheck, ChartLine, ClipboardList, Ellipsis, FileText, FolderKanban, Goal, LayoutDashboard, NotebookPen, Repeat,
  Bell, Settings, SquareCheckBig, Sunrise, X, type LucideIcon,
} from "lucide-react";
import { setAreaAction } from "@/app/actions";
import { smooth, snap } from "@/lib/motion";

type AreaOpt = { id: string; name: string; color: string; icon: string };
type Item = { href: string; label: string; icon: LucideIcon; group: string; badge?: number };

export const NAV: Item[] = [
  { href: "/today", label: "Today", icon: Sunrise, group: "Plan" },
  { href: "/", label: "Dashboard", icon: LayoutDashboard, group: "Plan" },
  { href: "/tasks", label: "Tasks", icon: SquareCheckBig, group: "Plan" },
  { href: "/projects", label: "Projects", icon: FolderKanban, group: "Plan" },
  { href: "/docs", label: "Plans & notes", icon: FileText, group: "Plan" },
  { href: "/habits", label: "Habits", icon: Repeat, group: "Grow" },
  { href: "/goals", label: "Goals", icon: Goal, group: "Grow" },
  { href: "/review", label: "Weekly review", icon: CalendarCheck, group: "Grow" },
  { href: "/log", label: "Daily log", icon: NotebookPen, group: "Track" },
  { href: "/metrics", label: "Metrics", icon: ChartLine, group: "Track" },
  { href: "/settings", label: "Settings", icon: Settings, group: "App" },
  { href: "/notifications", label: "Notifications", icon: Bell, group: "App" },
  { href: "/connect", label: "Claude", icon: Bot, group: "App" },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

/** The highlight shows on the clicked item at once, before the server answers (the page feels instant). */
function useOptimisticPath() {
  const path = usePathname();
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => setPending(null), [path]);
  // plain clicks only: ctrl/cmd-click opens a new tab and must not move the highlight
  const go = (href: string) => (e: React.MouseEvent) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) setPending(href); };
  return { path: pending ?? path, go };
}

/** Raised white tab used for the selected item in the sidebar. */
function Tab({ id }: { id: string }) {
  return <motion.span layoutId={id} className="absolute inset-0 rounded-lg bg-paper shadow-[0_1px_2px_rgba(10,10,10,.06),0_0_0_1px_rgba(10,10,10,.04)]" transition={snap} />;
}

/** Area switcher: "All" + each area. */
export function AreaSwitcher({ areas, current }: { areas: AreaOpt[]; current: string }) {
  const [sel, setSel] = useState(current);
  const [pending, start] = useTransition();
  const router = useRouter();
  useEffect(() => setSel(current), [current]);
  const pick = (id: string) => {
    if (id === sel) return;
    setSel(id);
    start(async () => { await setAreaAction(id); router.refresh(); });
  };
  const items = [{ id: "all", name: "All areas", color: "", icon: "" }, ...areas];
  return (
    <div className="flex flex-col gap-px" aria-busy={pending}>
      {items.map((a) => {
        const on = sel === a.id;
        return (
          <button key={a.id} onClick={() => pick(a.id)} aria-pressed={on}
            className={`relative flex items-center gap-2.5 rounded-lg px-2.5 py-[6px] text-left text-[13px] transition-colors duration-160 ${on ? "" : "hover:bg-black/[.035]"}`}>
            {on && <Tab id="area-tab" />}
            <span className="relative flex h-4 w-4 items-center justify-center">
              {a.id === "all"
                ? <span className="grid grid-cols-2 gap-[2px]">{[0, 1, 2, 3].map((k) => <span key={k} className={`h-[5px] w-[5px] rounded-[1.5px] ${on ? "bg-ink" : "bg-neutral-400"}`} />)}</span>
                : <span className="h-2 w-2 rounded-full" style={{ background: a.color }} />}
            </span>
            <span className={`relative flex-1 truncate ${on ? "font-semibold text-ink" : "font-medium text-neutral-600"}`}>{a.name}</span>
            {on && pending && <span className="relative h-1.5 w-1.5 animate-breathe rounded-full bg-neutral-400" />}
          </button>
        );
      })}
    </div>
  );
}

/** Compact area chips for phones. */
export function AreaChips({ areas, current }: { areas: AreaOpt[]; current: string }) {
  const [sel, setSel] = useState(current);
  const [, start] = useTransition();
  const router = useRouter();
  useEffect(() => setSel(current), [current]);
  const items = [{ id: "all", name: "All", color: "", icon: "" }, ...areas];
  return (
    <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:hidden">
      {items.map((a) => {
        const on = sel === a.id;
        return (
          <motion.button whileTap={{ scale: 0.95 }} transition={snap} key={a.id}
            onClick={() => { if (on) return; setSel(a.id); start(async () => { await setAreaAction(a.id); router.refresh(); }); }}
            className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-160 ${on ? "text-white" : "bg-paper text-neutral-600 ring-1 ring-inset ring-line"}`}>
            {on && <motion.span layoutId="area-chip" className="absolute inset-0 rounded-full bg-ink" transition={snap} />}
            {a.color && <span className="relative h-1.5 w-1.5 rounded-full" style={{ background: a.color }} />}
            <span className="relative">{a.name}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

export function SideNav({ openTasks }: { openTasks: number }) {
  const { path, go } = useOptimisticPath();
  const groups = Array.from(new Set(NAV.map((n) => n.group)));
  return (
    <nav className="flex flex-col gap-4">
      {groups.map((g) => (
        <div key={g}>
          <p className="label px-2.5">{g}</p>
          <div className="flex flex-col gap-px">
            {NAV.filter((n) => n.group === g).map((n) => {
              const on = isActive(path, n.href);
              return (
                <Link key={n.href} href={n.href} onClick={go(n.href)} aria-current={on ? "page" : undefined}
                  className={`group relative flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13.5px] transition-colors duration-160 ${on ? "" : "hover:bg-black/[.035]"}`}>
                  {on && <Tab id="nav-tab" />}
                  <n.icon className={`relative h-4 w-4 transition-colors duration-160 ${on ? "text-ink" : "text-neutral-400 group-hover:text-neutral-600"}`} strokeWidth={on ? 2.2 : 2} />
                  <span className={`relative flex-1 transition-colors duration-160 ${on ? "font-semibold text-ink" : "font-medium text-neutral-600 group-hover:text-ink"}`}>{n.label}</span>
                  {n.href === "/tasks" && openTasks > 0 && (
                    <span className="relative text-[11px] font-medium tabular-nums text-neutral-400">{openTasks}</span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

const TABS = ["/today", "/tasks", "/habits", "/goals"];

/** Phone bottom bar + "More" sheet (drag down to close). */
export function MobileNav() {
  const { path, go } = useOptimisticPath();
  const [open, setOpen] = useState(false);
  const tabs = NAV.filter((n) => TABS.includes(n.href));
  const more = NAV.filter((n) => !TABS.includes(n.href));
  const moreActive = more.some((n) => isActive(path, n.href));
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-paper/90 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        {tabs.map((n) => {
          const on = isActive(path, n.href);
          return (
            <Link key={n.href} href={n.href} onClick={go(n.href)} aria-current={on ? "page" : undefined}
              className="relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold">
              <span className="relative rounded-full px-4 py-1">
                {on && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-black/[.07]" transition={snap} />}
                <n.icon className={`relative h-[19px] w-[19px] transition-colors duration-160 ${on ? "text-ink" : "text-neutral-400"}`} strokeWidth={on ? 2.3 : 2} />
              </span>
              <span className={`transition-colors duration-160 ${on ? "text-ink" : "text-neutral-400"}`}>{n.label}</span>
            </Link>
          );
        })}
        <button onClick={() => setOpen(true)} className="relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold">
          <span className="relative rounded-full px-4 py-1">
            {moreActive && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-black/[.07]" transition={snap} />}
            <Ellipsis className={`relative h-[19px] w-[19px] ${moreActive ? "text-ink" : "text-neutral-400"}`} />
          </span>
          <span className={moreActive ? "text-ink" : "text-neutral-400"}>More</span>
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-ink/30 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setOpen(false)} />
            <motion.div
              className="fixed inset-x-0 bottom-0 z-50 rounded-t-[22px] bg-paper p-4 pb-[calc(env(safe-area-inset-bottom)+16px)] shadow-pop lg:hidden"
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={smooth}
              drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.5 }}
              onDragEnd={(_, info) => { if (info.offset.y > 80 || info.velocity.y > 500) setOpen(false); }}
            >
              <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-neutral-200" />
              <div className="mb-3 flex items-center justify-between px-1">
                <p className="text-sm font-semibold">More</p>
                <button onClick={() => setOpen(false)} className="icon-btn" aria-label="Close"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {more.map((n) => {
                  const on = isActive(path, n.href);
                  return (
                    <Link key={n.href} href={n.href} onClick={(e) => { go(n.href)(e); setOpen(false); }}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center text-[11px] font-semibold transition duration-160 active:scale-95 ${on ? "bg-ink text-white" : "bg-mist text-neutral-700"}`}>
                      <n.icon className="h-5 w-5" strokeWidth={2} /> {n.label}
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export const PAGE_ICONS = { ClipboardList };
