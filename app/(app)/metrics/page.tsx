import { X } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { listMetrics, metricNames } from "@/lib/data";
import { today } from "@/lib/dates";
import { AreaSelect, AreaTag, Empty, LineChart, PageHeader } from "@/components/ui";
import { ConfirmButton, RollingNumber, SubmitButton } from "@/components/client";
import { addMetricAction, deleteMetricAction } from "@/app/actions";

const SUGGESTED = ["ad spend $", "bot starts", "buyers", "revenue DA", "study hours", "weight kg", "run km", "sleep h", "pages read"];

export default async function MetricsPage() {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const [list, allNames] = await Promise.all([listMetrics({ area: areaId }), metricNames()]);
  const names = Array.from(new Set(list.map((m) => m.name))).sort();
  const amap = new Map(areas.map((a) => [a.id, a]));

  return (
    <>
      <PageHeader title="Metrics" area={area} />
      <form action={addMetricAction} className="card mb-6 flex flex-wrap items-center gap-2">
        <input type="hidden" name="redirect" value="/metrics" />
        <input name="name" required list="metric-names" placeholder="Metric" className="input min-w-0 flex-1" />
        <input name="value" required inputMode="decimal" placeholder="Value" className="input w-20" />
        <SubmitButton>Add</SubmitButton>
        <details className="w-full">
          <summary className="cursor-pointer text-xs font-medium text-muted">Details</summary>
          <div className="grid gap-2 pt-2 sm:grid-cols-3">
        <input type="date" name="date" defaultValue={today()} className="input" aria-label="Date" />
        <input name="note" placeholder="Note" className="input" dir="auto" />
        <AreaSelect areas={areas} defaultValue={areaId} />
          </div>
        </details>
        <datalist id="metric-names">{Array.from(new Set([...allNames, ...SUGGESTED])).map((n) => <option key={n} value={n} />)}</datalist>
      </form>
      {names.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {names.map((name) => {
            const series = list.filter((m) => m.name === name);
            const total = series.reduce((s, m) => s + m.value, 0);
            const last = series[series.length - 1], prev = series[series.length - 2];
            const diff = prev ? last.value - prev.value : null;
            const a = amap.get(last.areaId);
            return (
              <section key={name} className="card">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted">{name} {areaId === "all" && <AreaTag area={a} />}</h2>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-xl font-semibold tabular-nums tracking-[-0.02em]"><RollingNumber value={last.value} /></span>
                      {diff !== null && diff !== 0 && <span className={`text-xs font-medium tabular-nums ${diff > 0 ? "text-neutral-500" : "text-muted"}`}>{diff > 0 ? "+" : "−"}{Math.abs(Math.round(diff * 100) / 100)}</span>}
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted">
                    <p>total <b className="font-semibold tabular-nums text-ink">{Math.round(total * 100) / 100}</b></p>
                    <p>{series.length} entries</p>
                  </div>
                </div>
                <LineChart points={series.slice(-30)} color={a?.color} />
                <details className="mt-2">
                  <summary className="inline-block cursor-pointer rounded text-xs font-medium text-muted hover:text-ink">Entries ({series.length})</summary>
                  <ul className="mt-2 divide-y divide-line text-sm">
                    {[...series].reverse().slice(0, 60).map((m) => (
                      <li key={m.id} className="group flex items-center gap-3 py-1">
                        <span className="w-24 tabular-nums text-muted">{m.date}</span>
                        <span className="w-20 font-semibold tabular-nums">{m.value}</span>
                        <span className="flex-1 truncate text-muted" dir="auto">{m.note}</span>
                        <form action={deleteMetricAction} className="shrink-0">
                          <input type="hidden" name="id" value={m.id} />
                          <ConfirmButton message="Delete this entry?" className="icon-btn"><X className="h-4 w-4" /><span className="sr-only">Delete entry</span></ConfirmButton>
                        </form>
                      </li>
                    ))}
                  </ul>
                </details>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card"><Empty>No metrics yet</Empty></div>
      )}
    </>
  );
}
