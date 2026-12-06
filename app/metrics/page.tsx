import { ChartLine, X } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { listMetrics } from "@/lib/data";
import { today } from "@/lib/dates";
import { Empty, LineChart, PageHeader, Shell } from "@/components/ui";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { addMetricAction, deleteMetricAction } from "@/app/actions";

const SUGGESTED = ["ad spend $", "bot starts", "top-ups", "buyers", "revenue DA", "profit DA", "messenger chats", "followers"];

export default async function MetricsPage() {
  await requireAuth();
  const all = await listMetrics();
  const names = Array.from(new Set(all.map((m) => m.name))).sort();

  return (
    <Shell active="/metrics">
      <PageHeader title="Metrics" sub="One number a day: spend, bot starts, buyers, revenue…" />
      <form action={addMetricAction} className="card mb-6 grid gap-2 sm:grid-cols-[auto_1fr_140px_1fr_auto]">
        <input type="hidden" name="redirect" value="/metrics" />
        <input type="date" name="date" defaultValue={today()} className="input" aria-label="Date" />
        <input name="name" required list="metric-names" placeholder="Metric (e.g. bot starts)" className="input" />
        <input name="value" required inputMode="decimal" placeholder="Value" className="input" />
        <input name="note" placeholder="Note (optional)" className="input" dir="auto" />
        <SubmitButton>Add</SubmitButton>
        <datalist id="metric-names">
          {Array.from(new Set([...names, ...SUGGESTED])).map((n) => <option key={n} value={n} />)}
        </datalist>
      </form>
      {names.length ? (
        <div className="stagger grid gap-4 lg:grid-cols-2">
          {names.map((name, i) => {
            const series = all.filter((m) => m.name === name);
            const total = series.reduce((s, m) => s + m.value, 0);
            const last = series[series.length - 1], prev = series[series.length - 2];
            const diff = prev ? last.value - prev.value : null;
            return (
              <section key={name} className="card" style={{ ["--i" as string]: i } as React.CSSProperties}>
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-muted">{name}</h2>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-black tabular-nums">{last.value}</span>
                      {diff !== null && diff !== 0 && (
                        <span className={`chip ${diff > 0 ? "bg-ink text-white" : "bg-brand text-white"}`}>{diff > 0 ? "▲" : "▼"} {Math.abs(Math.round(diff * 100) / 100)}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted">
                    <p>total <b className="text-ink">{Math.round(total * 100) / 100}</b></p>
                    <p>{series.length} entries</p>
                  </div>
                </div>
                <LineChart points={series.slice(-30)} />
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
        <div className="card"><Empty icon={ChartLine}>Log one number per day (ad spend, bot starts, buyers, revenue). Charts appear here.</Empty></div>
      )}
    </Shell>
  );
}
