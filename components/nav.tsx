"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot, CalendarCheck, ChartLine, ClipboardList, Ellipsis, FileText, FolderKanban, Goal, LayoutDashboard, Layers, NotebookPen, Repeat,
  Send, Settings, SquareCheckBig, Sunrise, X, type LucideIcon,
} from "lucide-react";
import { setAreaAction } from "@/app/actions";
import { AREA_ICONS } from "@/lib/area-style";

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
  { href: "/telegram", label: "Telegram", icon: Send, group: "App" },
  { href: "/connect", label: "Claude", icon: Bot, group: "App" },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

/** Area switcher: "All" + each area, with a sliding highlight. */
export function AreaSwitcher({ areas, current }: { areas: AreaOpt[]; current: string }) {
  const [sel, setSel] = useState(current);
  const [pending, start] = useTransition();
  const router = useRouter();
  const pick = (id: string) => {
    setSel(id);
    start(async () => { await setAreaAction(id); router.refresh(); });
  };
  const items = [{ id: "all", name: "All areas", color: "#0A0A0A", icon: "" }, ...areas];
  return (
    <div className={`flex flex-col gap-0.5 transition ${pending ? "opacity-70" : ""}`}>
      {items.map((a) => {
        const Icon = a.icon ? AREA_ICONS[a.icon] ?? Layers : Layers;
        const on = sel === a.id;
        return (
          <button key={a.id} onClick={() => pick(a.id)} className="relative flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-[13px] font-medium">
            {on && <motion.span layoutId="area-pill" className="absolute inset-0 rounded-lg" style={{ background: a.id === "all" ? "#F0F0F0" : `${a.color}14` }} transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative flex h-5 w-5 items-center justify-center rounded-md" style={{ background: on ? a.color : "transparent", color: on ? "#fff" : a.color }}>
              <Icon className="h-3.5 w-3.5" />
            </span>
            <span className={`relative flex-1 truncate ${on ? "font-semibold text-ink" : "text-neutral-600"}`}>{a.name}</span>
            {on && <motion.span layoutId="area-dot" className="relative h-1.5 w-1.5 rounded-full" style={{ background: a.color }} />}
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
  const items = [{ id: "all", name: "All", color: "#0A0A0A", icon: "" }, ...areas];
  return (
    <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:hidden">
      {items.map((a) => {
        const on = sel === a.id;
        return (
          <motion.button whileTap={{ scale: 0.94 }} key={a.id} onClick={() => { setSel(a.id); start(async () => { await setAreaAction(a.id); router.refresh(); }); }}
            className={`relative shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${on ? "text-white" : "bg-paper text-neutral-600 ring-1 ring-line"}`}>
            {on && <motion.span layoutId="area-chip" className="absolute inset-0 rounded-full" style={{ background: a.color }} transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative">{a.name}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

export function SideNav({ openTasks }: { openTasks: number }) {
  const path = usePathname();
  const groups = Array.from(new Set(NAV.map((n) => n.group)));
  return (
    <nav className="flex flex-col gap-3">
      {groups.map((g) => (
        <div key={g}>
          <p className="label px-3">{g}</p>
          <div className="flex flex-col gap-0.5">
            {NAV.filter((n) => n.group === g).map((n) => {
              const on = isActive(path, n.href);
              return (
                <Link key={n.href} href={n.href} className="group relative flex items-center gap-3 rounded-xl px-3 py-[7px] text-sm font-medium">
                  {on && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-xl bg-ink shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                  <n.icon className={`relative h-[18px] w-[18px] transition ${on ? "text-white" : "text-neutral-400 group-hover:text-ink"}`} />
                  <span className={`relative flex-1 transition ${on ? "text-white" : "text-neutral-600 group-hover:translate-x-0.5 group-hover:text-ink"}`}>{n.label}</span>
                  {n.href === "/tasks" && openTasks > 0 && (
                    <span className={`relative rounded-full px-1.5 text-[11px] font-semibold ${on ? "bg-white/20 text-white" : "bg-mist text-muted"}`}>{openTasks}</span>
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
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const tabs = NAV.filter((n) => TABS.includes(n.href));
  const more = NAV.filter((n) => !TABS.includes(n.href));
  const moreActive = more.some((n) => isActive(path, n.href));
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-paper/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {tabs.map((n) => {
          const on = isActive(path, n.href);
          return (
            <Link key={n.href} href={n.href} className="relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold">
              <span className="relative rounded-xl px-3 py-1">
                {on && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-xl bg-ink" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <n.icon className={`relative h-[18px] w-[18px] ${on ? "text-white" : "text-neutral-400"}`} />
              </span>
              <span className={on ? "text-ink" : "text-neutral-400"}>{n.label}</span>
            </Link>
          );
        })}
        <button onClick={() => setOpen(true)} className="relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold">
          <span className="relative rounded-xl px-3 py-1">
            {moreActive && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-xl bg-ink" />}
            <Ellipsis className={`relative h-[18px] w-[18px] ${moreActive ? "text-white" : "text-neutral-400"}`} />
          </span>
          <span className={moreActive ? "text-ink" : "text-neutral-400"}>More</span>
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div
              className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl bg-paper p-4 pb-[calc(env(safe-area-inset-bottom)+16px)] shadow-lift lg:hidden"
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 420, damping: 40 }}
              drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => { if (info.offset.y > 80 || info.velocity.y > 500) setOpen(false); }}
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-neutral-200" />
              <div className="mb-2 flex items-center justify-between px-1">
                <p className="text-sm font-bold">More</p>
                <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-muted"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {more.map((n, i) => {
                  const on = isActive(path, n.href);
                  return (
                    <motion.div key={n.href} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i }}>
                      <Link href={n.href} onClick={() => setOpen(false)}
                        className={`flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center text-[11px] font-semibold transition ${on ? "bg-ink text-white" : "bg-mist text-neutral-700 active:scale-95"}`}>
                        <n.icon className="h-5 w-5" /> {n.label}
                      </Link>
                    </motion.div>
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
