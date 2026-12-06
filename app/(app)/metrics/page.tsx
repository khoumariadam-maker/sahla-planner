import { ChartLine, X } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { listMetrics, metricNames } from "@/lib/data";
import { today } from "@/lib/dates";
import { AreaSelect, AreaTag, Empty, LineChart, PageHeader } from "@/components/ui";
import { ConfirmButton, SubmitButton } from "@/components/client";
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
      <PageHeader title="Metrics" sub="One number a day: spend, bot starts, study hours, km run…" area={area} />
      <form action={addMetricAction} className="card mb-6 grid gap-2 sm:grid-cols-[auto_1fr_120px_1fr_auto_auto]">
        <input type="hidden" name="redirect" value="/metrics" />
        <input type="date" name="date" defaultValue={today()} className="input" aria-label="Date" />
        <input name="name" required list="metric-names" placeholder="Metric (e.g. bot starts)" className="input" />
        <input name="value" required inputMode="decimal" placeholder="Value" className="input" />
        <input name="note" placeholder="Note (optional)" className="input" dir="auto" />
        <AreaSelect areas={areas} defaultValue={areaId} />
        <SubmitButton>Add</SubmitButton>
        <datalist id="metric-names">{Array.from(new Set([...allNames, ...SUGGESTED])).map((n) => <option key={n} value={n} />)}</datalist>
      </form>
      <p className="-mt-4 mb-6 px-1 text-[11px] text-muted">A metric stays in the area where it was first recorded.</p>
      {names.length ? (
        <div className="stagger grid gap-4 lg:grid-cols-2">
          {names.map((name, i) => {
            const series = list.filter((m) => m.name === name);
            const total = series.reduce((s, m) => s + m.value, 0);
            const last = series[series.length - 1], prev = series[series.length - 2];
            const diff = prev ? last.value - prev.value : null;
            const a = amap.get(last.areaId);
            return (
              <section key={name} className="card" style={{ ["--i" as string]: i } as React.CSSProperties}>
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-muted">{name} {areaId === "all" && <AreaTag area={a} />}</h2>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-black tabular-nums">{last.value}</span>
                      {diff !== null && diff !== 0 && <span className={`chip ${diff > 0 ? "bg-ink text-white" : "bg-brand text-white"}`}>{diff > 0 ? "▲" : "▼"} {Math.abs(Math.round(diff * 100) / 100)}</span>}
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted">
                    <p>total <b className="text-ink">{Math.round(total * 100) / 100}</b></p>
                    <p>{series.length} entries</p>
                  </div>
                </div>
                <LineChart points={series.slice(-30)} color={a?.color} />
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-ink">Entries</summary>
                  <ul className="mt-2 divide-y divide-line text-sm">
                    {[...series].reverse().slice(0, 60).map((m) => (
                      <li key={m.id} className="group flex items-center gap-3 py-1.5">
                        <span className="w-24 text-muted">{m.date}</span>
                        <span className="w-20 font-semibold tabular-nums">{m.value}</span>
                        <span className="flex-1 truncate text-muted" dir="auto">{m.note}</span>
                        <form action={deleteMetricAction} className="opacity-0 transition group-hover:opacity-100">
                          <input type="hidden" name="id" value={m.id} />
                          <ConfirmButton message="Delete this entry?" className="rounded-md p-0.5 text-muted hover:text-brand"><X className="h-3.5 w-3.5" /></ConfirmButton>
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
        <div className="card"><Empty icon={ChartLine}>Log one number per day. Charts appear here, and goals can follow these numbers.</Empty></div>
      )}
    </>
  );
}
