import Link from "next/link";
import {
  Bot, ChartLine, FileText, FolderKanban, Inbox, LayoutDashboard, LogOut, NotebookPen, SquareCheckBig, type LucideIcon,
} from "lucide-react";
import { logoutAction, setTaskStatusAction } from "@/app/actions";
import { AutoSelect, DoneCheckbox } from "./client";
import { CommandPalette, PaletteButton } from "./palette";
import { LABELS, TASK_STATUSES, type Project, type Task } from "@/lib/types";
import { listDocs, listProjects, listTasks } from "@/lib/data";
import { relDay, today } from "@/lib/dates";

const NAV: { href: string; label: string; icon: LucideIcon; short: string }[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, short: "Home" },
  { href: "/tasks", label: "Tasks", icon: SquareCheckBig, short: "Tasks" },
  { href: "/projects", label: "Projects", icon: FolderKanban, short: "Projects" },
  { href: "/docs", label: "Plans & notes", icon: FileText, short: "Notes" },
  { href: "/log", label: "Daily log", icon: NotebookPen, short: "Log" },
  { href: "/metrics", label: "Metrics", icon: ChartLine, short: "Metrics" },
  { href: "/connect", label: "Claude", icon: Bot, short: "Claude" },
];

function Logo() {
  return (
    <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-[17px] font-black text-white shadow-sm">
      S<span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-brand" />
    </span>
  );
}

export async function Shell({ active, children }: { active: string; children: React.ReactNode }) {
  const [projects, tasks, docs] = await Promise.all([listProjects(), listTasks({ openOnly: true }), listDocs()]);
  const openCount = tasks.length;
  return (
    <div className="min-h-screen">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-paper/90 px-3 py-4 backdrop-blur lg:flex">
        <Link href="/" className="mb-5 flex items-center gap-2.5 px-2">
          <Logo />
          <span className="leading-tight">
            <span className="block text-[15px] font-black tracking-tight">Sahla</span>
            <span className="block text-[11px] font-medium text-muted">Planner</span>
          </span>
        </Link>
        <PaletteButton className="mb-4" />
        <nav className="flex flex-col gap-0.5">
          {NAV.map((n, i) => {
            const on = active === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                style={{ animationDelay: `${i * 30}ms` }}
                className={`group flex animate-slide-in items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition duration-150 ${
                  on ? "bg-ink text-white shadow-sm" : "text-neutral-600 hover:bg-mist hover:text-ink"
                }`}
              >
                <n.icon className={`h-[18px] w-[18px] transition ${on ? "" : "text-neutral-400 group-hover:text-ink"}`} />
                <span className="flex-1">{n.label}</span>
                {n.href === "/tasks" && openCount > 0 && (
                  <span className={`rounded-full px-1.5 text-[11px] font-semibold ${on ? "bg-white/20" : "bg-mist text-muted"}`}>{openCount}</span>
                )}
              </Link>
            );
          })}
        </nav>
        {projects.filter((p) => p.status === "active").length > 0 && (
          <div className="mt-6">
            <p className="label px-3">Active projects</p>
            <div className="flex flex-col gap-0.5">
              {projects.filter((p) => p.status === "active").slice(0, 6).map((p) => (
                <Link key={p.id} href={`/projects/${p.id}`} className="flex items-center gap-2 truncate rounded-lg px-3 py-1.5 text-[13px] text-neutral-600 transition hover:bg-mist hover:text-ink" dir="auto">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" /> <span className="truncate">{p.name}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
        <div className="mt-auto space-y-2 px-1">
          <p className="px-2 text-[11px] text-neutral-400">
            <span className="kbd">N</span> new task · <span className="kbd">/</span> search
          </p>
          <form action={logoutAction}>
            <button className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-muted transition hover:bg-mist hover:text-ink">
              <LogOut className="h-3.5 w-3.5" /> Log out
            </button>
          </form>
        </div>
      </aside>

      {/* mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-2.5 backdrop-blur lg:hidden">
        <Link href="/"><Logo /></Link>
        <PaletteButton className="flex-1" />
        <form action={logoutAction}>
          <button aria-label="Log out" className="rounded-lg p-2 text-muted hover:bg-mist"><LogOut className="h-4 w-4" /></button>
        </form>
      </header>

      <main className="px-4 pb-28 pt-5 lg:ml-60 lg:px-8 lg:pb-10 lg:pt-8">
        <div className="mx-auto max-w-6xl animate-fade-up">{children}</div>
      </main>

      {/* mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-paper/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {NAV.slice(0, 6).map((n) => {
          const on = active === n.href;
          return (
            <Link key={n.href} href={n.href} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition ${on ? "text-ink" : "text-neutral-400"}`}>
              <span className={`rounded-lg p-1 transition ${on ? "bg-ink text-white" : ""}`}><n.icon className="h-[18px] w-[18px]" /></span>
              {n.short}
            </Link>
          );
        })}
      </nav>

      <CommandPalette
        projects={projects.map((p) => ({ id: p.id, name: p.name }))}
        tasks={tasks.slice(0, 300).map((t) => ({ id: t.id, title: t.title }))}
        docs={docs.map((d) => ({ id: d.id, title: d.title }))}
      />
    </div>
  );
}

export function PageHeader({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {sub && <p className="mb-0.5 text-sm font-medium text-muted">{sub}</p>}
        <h1 className="h1" dir="auto">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Bar({ percent, delay = 0 }: { percent: number; delay?: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-mist">
      <div
        className="h-full origin-left animate-grow-x rounded-full bg-ink"
        style={{ width: `${Math.max(0, Math.min(100, percent))}%`, animationDelay: `${delay}ms` }}
      />
    </div>
  );
}

/** Circular progress (animated). */
export function Ring({ percent, size = 56, stroke = 6, delay = 0, label }: { percent: number; size?: number; stroke?: number; delay?: number; label?: React.ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(100, percent)) / 100);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EFEFEF" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={percent >= 100 ? "#E10600" : "#0A0A0A"} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={off} className="ring-arc"
          style={{ ["--c" as string]: c, ["--d" as string]: `${delay}ms` } as React.CSSProperties}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-ink">{label ?? `${percent}%`}</span>
    </div>
  );
}

/** Donut of task statuses. */
export function Donut({ counts }: { counts: Record<"todo" | "doing" | "blocked" | "done", number> }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const segs: { key: keyof typeof counts; color: string }[] = [
    { key: "done", color: "#0A0A0A" }, { key: "doing", color: "#737373" }, { key: "blocked", color: "#E10600" }, { key: "todo", color: "#E2E2E2" },
  ];
  const size = 132, stroke = 16, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex items-center gap-5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F3F3F3" strokeWidth={stroke} />
          {total > 0 && segs.map((s, i) => {
            const len = (counts[s.key] / total) * c;
            const el = (
              <circle key={s.key} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke}
                strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc} className="ring-arc"
                style={{ ["--c" as string]: -acc + len, ["--d" as string]: `${i * 120}ms` } as React.CSSProperties} />
            );
            acc += len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black">{total ? Math.round((counts.done / total) * 100) : 0}%</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">done</span>
        </div>
      </div>
      <ul className="space-y-1.5 text-sm">
        {segs.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            <span className="w-16 text-neutral-600">{LABELS[s.key]}</span>
            <span className="font-bold">{counts[s.key]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 14-day bars: done (black) and created (grey). */
export function ActivityBars({ data }: { data: { date: string; done: number; created: number }[] }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.done, d.created)));
  const t = today();
  return (
    <div>
      <div className="flex h-32 items-end gap-1.5">
        {data.map((d, i) => (
          <div key={d.date} className="group relative flex h-full flex-1 items-end justify-center gap-[2px]">
            <div className="bar-grow w-1/2 rounded-t-md bg-neutral-200" style={{ height: `${(d.created / max) * 100}%`, ["--i" as string]: i } as React.CSSProperties} />
            <div className={`bar-grow w-1/2 rounded-t-md ${d.date === t ? "bg-brand" : "bg-ink"}`} style={{ height: `${(d.done / max) * 100}%`, ["--i" as string]: i } as React.CSSProperties} />
            <span className="pointer-events-none absolute -top-9 z-10 hidden whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[11px] font-semibold text-white shadow-lift group-hover:block">
              {d.date.slice(5)} · {d.done} done · {d.created} new
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] font-medium text-muted">
        <span>{data[0]?.date.slice(5)}</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-ink" />done</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-neutral-200" />added</span>
        </span>
        <span>today</span>
      </div>
    </div>
  );
}

export function DueChip({ due, done }: { due: string | null; done?: boolean }) {
  if (!due) return null;
  const t = today();
  const late = !done && due < t;
  const isToday = due === t;
  return (
    <span className={`chip ${late ? "bg-brand text-white" : isToday ? "bg-ink text-white" : "bg-mist text-neutral-700"}`} title={due}>
      {relDay(due)}
    </span>
  );
}

const STATUS_STYLE: Record<string, string> = {
  todo: "bg-mist text-neutral-700",
  doing: "bg-ink text-white",
  blocked: "bg-brand text-white",
  done: "bg-neutral-100 text-neutral-500",
};

export function TaskRow({ task, project, redirectTo, i = 0 }: { task: Task; project?: Project | null; redirectTo?: string; i?: number }) {
  const href = `/tasks/${task.id}${redirectTo ? `?back=${encodeURIComponent(redirectTo)}` : ""}`;
  const done = task.status === "done";
  return (
    <div
      className="group -mx-2 flex animate-fade-up items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-mist/70"
      style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}
    >
      <DoneCheckbox id={task.id} done={done} />
      <Link href={href} className={`min-w-0 flex-1 truncate text-sm font-medium transition group-hover:translate-x-0.5 ${done ? "text-muted line-through" : ""}`} dir="auto">
        {task.priority === "high" && !done && <span className="me-1.5 inline-block h-1.5 w-1.5 -translate-y-0.5 rounded-full bg-brand" />}
        {task.title}
      </Link>
      <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
        {project && (
          <Link href={`/projects/${project.id}`} className="chip max-w-[140px] truncate bg-mist text-neutral-700 hover:bg-line" dir="auto">
            {project.name}
          </Link>
        )}
        {task.assignee !== "owner" && <span className="chip bg-paper text-neutral-600 ring-1 ring-line">{LABELS[task.assignee]}</span>}
        {task.status !== "todo" && task.status !== "done" && (
          <form action={setTaskStatusAction}>
            <input type="hidden" name="id" value={task.id} />
            <AutoSelect name="status" defaultValue={task.status} aria-label="Status" className={`chip cursor-pointer appearance-none border-0 py-0.5 ${STATUS_STYLE[task.status]}`}>
              {TASK_STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
            </AutoSelect>
          </form>
        )}
      </div>
      <DueChip due={task.due} done={done} />
    </div>
  );
}

export function Empty({ children, icon: Icon = Inbox }: { children: React.ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-center gap-2 px-1 py-8 text-center animate-fade-in">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-mist text-neutral-400"><Icon className="h-5 w-5" /></span>
      <p className="max-w-xs text-sm text-muted">{children}</p>
    </div>
  );
}

/** Line chart with an animated area (server-rendered SVG). */
export function LineChart({ points, height = 140 }: { points: { date: string; value: number }[]; height?: number }) {
  if (points.length === 0) return <Empty>No data yet</Empty>;
  const w = 600, h = height, pad = 20;
  const vals = points.map((p) => p.value);
  const min = Math.min(0, ...vals), max = Math.max(...vals, min + 1);
  const x = (i: number) => (points.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (points.length - 1));
  const y = (v: number) => h - pad - ((v - min) / (max - min)) * (h - 2 * pad);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const area = `${d} L${x(points.length - 1).toFixed(1)},${h - pad} L${x(0).toFixed(1)},${h - pad} Z`;
  const id = `g${Math.abs(points.reduce((a, p) => a + p.value * 31 + p.date.length, 7)) % 100000}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full overflow-visible" role="img" aria-label="chart">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#0A0A0A" stopOpacity=".12" />
          <stop offset="100%" stopColor="#0A0A0A" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1={pad} x2={w - pad} y1={h - pad} y2={h - pad} stroke="#EDEDED" />
      <path d={area} fill={`url(#${id})`} className="animate-fade-in" />
      <path d={d} fill="none" stroke="#0A0A0A" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" pathLength={1}
        strokeDasharray="1" className="ring-arc" style={{ ["--c" as string]: 1 } as React.CSSProperties} strokeDashoffset={0} />
      {points.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.value)} r={i === points.length - 1 ? 5 : 3} fill={i === points.length - 1 ? "#E10600" : "#0A0A0A"} className="animate-fade-in" style={{ animationDelay: `${300 + i * 20}ms` }}>
          <title>{`${p.date}: ${p.value}`}</title>
        </circle>
      ))}
    </svg>
  );
}

export function ProjectSelect({ projects, defaultValue, name = "projectId" }: { projects: Project[]; defaultValue?: string | null; name?: string }) {
  return (
    <select name={name} defaultValue={defaultValue ?? ""} className="input">
      <option value="">No project</option>
      {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );
}
