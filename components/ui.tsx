import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { LABELS, type Area, type Project } from "@/lib/types";
import { relDay, today } from "@/lib/dates";
import type { Lookup } from "./task-list";

/** Small colour dot that stands for an area everywhere (no big colour fills). */
export function AreaDot({ color, size = 8, className = "" }: { color?: string; size?: number; className?: string }) {
  return <span aria-hidden className={`inline-block shrink-0 rounded-full ${className}`} style={{ width: size, height: size, background: color ?? "#0A0A0A" }} />;
}

export function PageHeader({ title, sub, children, area }: { title: string; sub?: React.ReactNode; children?: React.ReactNode; area?: Area | null }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {sub && <p className="mb-1 text-[13px] font-medium text-muted">{sub}</p>}
        <h1 className="h1 flex flex-wrap items-center gap-x-3 gap-y-1" dir="auto">
          {title}
          {area && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1 text-xs font-semibold tracking-normal text-neutral-700">
              <AreaDot color={area.color} size={7} /> {area.name}
            </span>
          )}
        </h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** Section title row: title, optional count, optional "All →" link or custom actions. */
export function SectionHeader({ title, icon: Icon, count, href, link = "All", children, className = "mb-3" }: {
  title: React.ReactNode; icon?: LucideIcon; count?: React.ReactNode; href?: string; link?: string; children?: React.ReactNode; className?: string;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <h2 className="h2 min-w-0">
        {Icon && <Icon className="h-4 w-4 shrink-0 text-neutral-400" strokeWidth={2} />}
        <span className="truncate">{title}</span>
        {count !== undefined && <span className="count">{count}</span>}
      </h2>
      {children}
      {href && <Link href={href} className="link-more shrink-0">{link} <ArrowRight className="h-3 w-3" /></Link>}
    </div>
  );
}

export function AreaTag({ area }: { area?: { name: string; color?: string; icon?: string } | null }) {
  if (!area) return null;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-neutral-600">
      <AreaDot color={area.color} size={7} /> {area.name}
    </span>
  );
}

export function Bar({ percent, delay = 0, color = "#0A0A0A" }: { percent: number; delay?: number; color?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-mist">
      <div className="h-full origin-left animate-grow-x rounded-full" style={{ width: `${Math.max(0, Math.min(100, percent))}%`, animationDelay: `${delay}ms`, background: color }} />
    </div>
  );
}

/** Circular progress (CSS-animated, server-rendered). */
export function Ring({ percent, size = 56, stroke = 6, delay = 0, label, color, track = "#F0F0F0" }: { percent: number; size?: number; stroke?: number; delay?: number; label?: React.ReactNode; color?: string; track?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, percent));
  const off = c * (1 - p / 100);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {p > 0 && (
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color ?? "#0A0A0A"} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={off} className="ring-arc" style={{ ["--c" as string]: c, ["--d" as string]: `${delay}ms` } as React.CSSProperties} />
        )}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold tabular-nums">{label ?? `${p}%`}</span>
    </div>
  );
}

/** Donut of task statuses. */
export function Donut({ counts }: { counts: Record<"todo" | "doing" | "blocked" | "done", number> }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const segs: { key: keyof typeof counts; color: string }[] = [
    { key: "done", color: "#0A0A0A" }, { key: "doing", color: "#737373" }, { key: "blocked", color: "#E10600" }, { key: "todo", color: "#E2E2E2" },
  ];
  return <DonutChart total={total} center={`${total ? Math.round((counts.done / total) * 100) : 0}%`} caption="done"
    parts={segs.map((s) => ({ label: LABELS[s.key], value: counts[s.key], color: s.color }))} />;
}

export function DonutChart({ parts, total, center, caption, size = 132 }: { parts: { label: string; value: number; color: string }[]; total: number; center: React.ReactNode; caption: string; size?: number }) {
  const stroke = 14, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F3F3F3" strokeWidth={stroke} />
          {total > 0 && parts.map((s, i) => {
            const len = (s.value / total) * c;
            const el = (
              <circle key={s.label + i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke}
                strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc} className="ring-arc"
                style={{ ["--c" as string]: -acc + len, ["--d" as string]: `${i * 90}ms` } as React.CSSProperties} />
            );
            acc += len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold tabular-nums">{center}</span>
          <span className="text-[10px] font-medium text-muted">{caption}</span>
        </div>
      </div>
      <ul className="space-y-1.5 text-sm">
        {parts.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
            <span className="min-w-[64px] text-neutral-600">{s.label}</span>
            <span className="font-semibold tabular-nums">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 14-day bars: done (black, today red) and added (grey). Hover shows the numbers. */
export function ActivityBars({ data }: { data: { date: string; done: number; created: number }[] }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.done, d.created)));
  const t = today();
  return (
    <div>
      <div className="flex h-28 items-end gap-1.5">
        {data.map((d, i) => (
          <div key={d.date} className="group relative flex h-full flex-1 items-end justify-center gap-[2px]">
            <div className="bar-grow w-1/2 rounded-t-[3px] bg-neutral-200 transition-colors duration-160 group-hover:bg-neutral-300" style={{ height: `${Math.max(d.created ? 4 : 0, (d.created / max) * 100)}%`, ["--i" as string]: i } as React.CSSProperties} />
            <div className={`bar-grow w-1/2 rounded-t-[3px] ${d.date === t ? "bg-brand" : "bg-ink"}`} style={{ height: `${Math.max(d.done ? 4 : 0, (d.done / max) * 100)}%`, ["--i" as string]: i } as React.CSSProperties} />
            {/* tooltip anchored inwards on the edges, so it never sticks out of the page */}
            <span className={`pointer-events-none absolute -top-8 z-10 translate-y-1 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-lift transition duration-160 ease-out group-hover:translate-y-0 group-hover:opacity-100 ${i < 3 ? "left-0" : i > data.length - 4 ? "right-0" : "left-1/2 -translate-x-1/2"}`}>
              {d.date.slice(5)} · {d.done} done · {d.created} new
            </span>
            <span className="absolute inset-x-0 bottom-0 h-px bg-line" />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-muted">
        <span className="tabular-nums">{data[0]?.date.slice(5)}</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-ink" />done</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-neutral-200" />added</span>
        </span>
        <span>today</span>
      </div>
    </div>
  );
}

/** Due date as text: red when late, bold when today, grey otherwise. */
export function DueChip({ due, done }: { due: string | null; done?: boolean }) {
  if (!due) return null;
  const t = today();
  const late = !done && due < t;
  return <span className={`whitespace-nowrap text-xs tabular-nums ${late ? "font-semibold text-brand" : due === t && !done ? "font-semibold text-ink" : "text-muted"}`} title={due}>{relDay(due)}</span>;
}

export function Empty({ children, icon: Icon }: { children: React.ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-center gap-2 px-2 py-8 text-center">
      {Icon && <Icon className="h-5 w-5 text-neutral-300" strokeWidth={1.75} />}
      <p className="max-w-xs text-sm leading-relaxed text-muted">{children}</p>
    </div>
  );
}

/** Line chart with a soft area (server-rendered SVG). */
export function LineChart({ points, height = 140, color = "#0A0A0A" }: { points: { date: string; value: number }[]; height?: number; color?: string }) {
  if (points.length === 0) return <Empty>No data yet</Empty>;
  const w = 600, h = height, pad = 12;
  const vals = points.map((p) => p.value);
  const min = Math.min(0, ...vals), max = Math.max(...vals, min + 1);
  const x = (i: number) => (points.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (points.length - 1));
  const y = (v: number) => h - pad - ((v - min) / (max - min)) * (h - 2 * pad);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const area = `${d} L${x(points.length - 1).toFixed(1)},${h - pad} L${x(0).toFixed(1)},${h - pad} Z`;
  const id = `g${Math.abs(points.reduce((a, p) => a + p.value * 31 + p.date.length, 7)) % 100000}${height}`;
  const last = points.length - 1;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full overflow-visible" role="img" aria-label="chart">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity=".10" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1={pad} x2={w - pad} y1={h - pad} y2={h - pad} stroke="#EDEDED" />
      <path d={area} fill={`url(#${id})`} className="animate-fade-in" />
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" pathLength={1}
        strokeDasharray="1" className="ring-arc" style={{ ["--c" as string]: 1 } as React.CSSProperties} strokeDashoffset={0} vectorEffect="non-scaling-stroke" />
      {points.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.value)} r={i === last ? 4.5 : 0} fill={color} stroke="#fff" strokeWidth={2} className="animate-fade-in" style={{ animationDelay: "600ms" }}>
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

export function AreaSelect({ areas, defaultValue, name = "areaId", className = "input" }: { areas: Area[]; defaultValue?: string | null; name?: string; className?: string }) {
  return (
    <select name={name} defaultValue={defaultValue && defaultValue !== "all" ? defaultValue : areas[0]?.id} className={className} aria-label="Area">
      {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
    </select>
  );
}

/** Lookup tables for client lists. */
export function lookups(projects: Project[], areas: Area[]): { projects: Lookup; areas: Lookup } {
  return {
    projects: Object.fromEntries(projects.map((p) => [p.id, { name: p.name }])),
    areas: Object.fromEntries(areas.map((a) => [a.id, { name: a.name, color: a.color }])),
  };
}
