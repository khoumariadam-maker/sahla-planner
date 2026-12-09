import Link from "next/link";
import { minutesLabel } from "@/lib/dates";
import type { Area } from "@/lib/types";

type Bal = { total: number; perArea: { area: Area; minutes: number }[]; sahlaShare: number; target: number; below: boolean };

/** Focus time per area this week as one segmented bar, with the Sahla target marked on it. */
export function BalanceBar({ b, compact }: { b: Bal; compact?: boolean }) {
  const parts = b.perArea.filter((p) => p.minutes > 0);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm text-muted">
          <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-ink">{b.sahlaShare}%</span>
          <span className="ms-1.5">Sahla</span>
          <span className="text-neutral-400"> · target {b.target}%</span>
        </p>
        {b.total > 0 && (
          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${b.below ? "text-brand" : "text-ink"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${b.below ? "bg-brand" : "bg-ink"}`} /> {b.below ? `${b.target - b.sahlaShare}% below target` : "On target"}
          </span>
        )}
      </div>
      <div className="relative pt-1">
        <div className="flex h-2.5 w-full origin-left animate-grow-x gap-[3px] overflow-hidden rounded-full">
          {parts.length ? parts.map((p) => (
            <div key={p.area.id} className="h-full first:rounded-s-full last:rounded-e-full" style={{ flexGrow: p.minutes, flexBasis: 0, background: p.area.color }} title={`${p.area.name}: ${minutesLabel(p.minutes)}`} />
          )) : <div className="h-full w-full rounded-full bg-mist" />}
        </div>
        {/* target notch: a short tick above and below the bar */}
        <span className="pointer-events-none absolute -bottom-1 top-0 w-[2px] -translate-x-1/2 rounded-full bg-ink" style={{ left: `${b.target}%` }} title={`Sahla target ${b.target}%`} />
      </div>
      {!compact && (
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs">
          {b.perArea.map((p) => (
            <span key={p.area.id} className={`flex items-center gap-1.5 ${p.minutes ? "text-neutral-600" : "text-neutral-400"}`}>
              <span className="h-2 w-2 rounded-full" style={{ background: p.area.color, opacity: p.minutes ? 1 : 0.35 }} /> {p.area.name}
              <span className={`tabular-nums ${p.minutes ? "font-semibold text-ink" : ""}`}>{minutesLabel(p.minutes)}</span>
            </span>
          ))}
          {b.total === 0 && <span className="w-full text-muted">No focus sessions yet this week. Start the timer to track your time. <Link href="/settings" className="font-medium text-ink underline decoration-neutral-300 underline-offset-2">Change the target</Link></span>}
        </div>
      )}
    </div>
  );
}
