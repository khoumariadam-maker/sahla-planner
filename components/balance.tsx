import Link from "next/link";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { minutesLabel } from "@/lib/dates";
import type { Area } from "@/lib/types";

type Bal = { total: number; perArea: { area: Area; minutes: number }[]; sahlaShare: number; target: number; below: boolean };

/** Focus time per area this week as one stacked bar, with the Sahla target marker. */
export function BalanceBar({ b, compact }: { b: Bal; compact?: boolean }) {
  const parts = b.perArea.filter((p) => p.minutes > 0);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold">
          Sahla <span className="tabular-nums">{b.sahlaShare}%</span> <span className="font-normal text-muted">of focus time · target {b.target}%</span>
        </p>
        {b.total > 0 && (b.below ? (
          <span className="chip animate-scale-in gap-1 bg-brand/10 text-brand"><AlertTriangle className="h-3 w-3" /> below target</span>
        ) : (
          <span className="chip animate-scale-in gap-1 bg-ink text-white"><CheckCircle2 className="h-3 w-3" /> on target</span>
        ))}
      </div>
      <div className="relative h-4 w-full overflow-hidden rounded-full bg-mist">
        <div className="flex h-full origin-left animate-grow-x">
          {parts.map((p) => (
            <div key={p.area.id} className="h-full transition-all" style={{ width: `${(p.minutes / Math.max(1, b.total)) * 100}%`, background: p.area.color }} title={`${p.area.name}: ${minutesLabel(p.minutes)}`} />
          ))}
        </div>
        <span className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-ink" style={{ left: `${b.target}%` }} title={`Sahla target ${b.target}%`} />
      </div>
      {!compact && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
          {b.perArea.map((p) => (
            <span key={p.area.id} className="flex items-center gap-1.5 text-neutral-600">
              <span className="h-2 w-2 rounded-full" style={{ background: p.area.color }} /> {p.area.name}
              <b className="tabular-nums text-ink">{minutesLabel(p.minutes)}</b>
            </span>
          ))}
          {b.total === 0 && <span className="text-muted">No focus sessions yet this week. Start the timer to track your time. <Link href="/settings" className="underline">Change the target</Link></span>}
        </div>
      )}
    </div>
  );
}
