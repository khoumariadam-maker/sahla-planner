import Link from "next/link";
import { logoutAction, setTaskStatusAction } from "@/app/actions";
import { AutoSelect } from "./client";
import { LABELS, TASK_STATUSES, type Project, type Task } from "@/lib/types";
import { today } from "@/lib/data";

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/tasks", label: "Tasks" },
  { href: "/projects", label: "Projects" },
  { href: "/docs", label: "Plans & notes" },
  { href: "/log", label: "Log" },
  { href: "/metrics", label: "Metrics" },
  { href: "/connect", label: "Claude" },
];

export function Shell({ active, children }: { active: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-mist/60">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/" className="flex shrink-0 items-center gap-2 font-black tracking-tight">
            <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-white">
              S<span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-brand" />
            </span>
            <span className="hidden sm:inline">Sahla Planner</span>
          </Link>
          <nav className="-mx-1 flex min-w-0 flex-1 gap-1 overflow-x-auto px-1 text-sm">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-medium ${
                  active === n.href ? "bg-ink text-white" : "text-neutral-700 hover:bg-mist"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <form action={logoutAction} className="shrink-0">
            <button className="whitespace-nowrap text-xs font-medium text-muted hover:text-ink">Log out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

export function Bar({ percent }: { percent: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-mist">
      <div className="h-full rounded-full bg-ink" style={{ width: `${Math.max(0, Math.min(100, percent))}%` }} />
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  todo: "bg-mist text-neutral-700",
  doing: "bg-ink text-white",
  blocked: "bg-brand text-white",
  done: "bg-neutral-200 text-neutral-500 line-through",
};
const PRIO_STYLE: Record<string, string> = { high: "text-brand", medium: "text-neutral-700", low: "text-muted" };

export function DueChip({ due, done }: { due: string | null; done?: boolean }) {
  if (!due) return null;
  const t = today();
  const late = !done && due < t;
  const isToday = due === t;
  return (
    <span className={`chip ${late ? "bg-brand text-white" : isToday ? "bg-ink text-white" : "bg-mist text-neutral-700"}`}>
      {late ? "Late · " : isToday ? "Today · " : ""}
      {due}
    </span>
  );
}

export function TaskRow({ task, project, redirectTo, compact }: { task: Task; project?: Project | null; redirectTo?: string; compact?: boolean }) {
  const href = `/tasks/${task.id}${redirectTo ? `?back=${encodeURIComponent(redirectTo)}` : ""}`;
  if (compact) {
    // board card: title on its own line, details below (fits narrow columns)
    return (
      <div className="mb-2 rounded-xl border border-line bg-paper p-2.5 last:mb-0">
        <Link href={href} className={`block text-sm font-medium leading-snug hover:underline ${task.status === "done" ? "text-muted line-through" : ""}`} dir="auto">
          {task.title}
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <form action={setTaskStatusAction}>
            <input type="hidden" name="id" value={task.id} />
            <AutoSelect name="status" defaultValue={task.status} aria-label="Status"
              className={`chip cursor-pointer appearance-none border-0 py-1 text-center ${STATUS_STYLE[task.status]}`}>
              {TASK_STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
            </AutoSelect>
          </form>
          <span className="chip bg-paper text-neutral-600 ring-1 ring-line">{LABELS[task.assignee]}</span>
          {task.priority === "high" && <span className="chip text-brand">● High</span>}
          <DueChip due={task.due} done={task.status === "done"} />
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 border-b border-line px-1 py-2.5 last:border-0">
      <form action={setTaskStatusAction}>
        <input type="hidden" name="id" value={task.id} />
        <AutoSelect
          name="status"
          defaultValue={task.status}
          aria-label="Status"
          className={`chip cursor-pointer appearance-none border-0 py-1 text-center ${STATUS_STYLE[task.status]}`}
        >
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {LABELS[s]}
            </option>
          ))}
        </AutoSelect>
      </form>
      <Link
        href={href}
        className={`min-w-0 flex-1 truncate text-sm font-medium hover:underline ${task.status === "done" ? "text-muted line-through" : ""}`}
        dir="auto"
      >
        {task.title}
      </Link>
      <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
        {project && (
          <Link href={`/projects/${project.id}`} className="chip bg-mist text-neutral-700 hover:bg-line">
            {project.name}
          </Link>
        )}
        <span className="chip bg-paper text-neutral-600 ring-1 ring-line">{LABELS[task.assignee]}</span>
        <span className={`chip ${PRIO_STYLE[task.priority]}`}>{task.priority === "high" ? "● High" : LABELS[task.priority]}</span>
      </div>
      <DueChip due={task.due} done={task.status === "done"} />
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-1 py-6 text-center text-sm text-muted">{children}</p>;
}

/** Simple SVG line chart (server-rendered). */
export function LineChart({ points, height = 140 }: { points: { date: string; value: number }[]; height?: number }) {
  if (points.length === 0) return <Empty>No data yet</Empty>;
  const w = 600, h = height, pad = 24;
  const vals = points.map((p) => p.value);
  const min = Math.min(0, ...vals), max = Math.max(...vals, min + 1);
  const x = (i: number) => (points.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (points.length - 1));
  const y = (v: number) => h - pad - ((v - min) / (max - min)) * (h - 2 * pad);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label="chart">
      <line x1={pad} x2={w - pad} y1={y(min)} y2={y(min)} stroke="#E5E5E5" />
      <path d={d} fill="none" stroke="#0A0A0A" strokeWidth={2.5} strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.value)} r={3.5} fill={i === points.length - 1 ? "#E10600" : "#0A0A0A"}>
          <title>{`${p.date}: ${p.value}`}</title>
        </circle>
      ))}
      <text x={pad} y={14} fontSize={11} fill="#737373">{max}</text>
      <text x={pad} y={h - 6} fontSize={11} fill="#737373">{points[0].date}</text>
      <text x={w - pad} y={h - 6} fontSize={11} fill="#737373" textAnchor="end">{points[points.length - 1].date}</text>
    </svg>
  );
}

export function ProjectSelect({ projects, defaultValue, name = "projectId" }: { projects: Project[]; defaultValue?: string | null; name?: string }) {
  return (
    <select name={name} defaultValue={defaultValue ?? ""} className="input">
      <option value="">No project</option>
      {projects.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}
