import { requireAuth } from "@/lib/session";
import { listMetrics, today } from "@/lib/data";
import { Empty, LineChart, Shell } from "@/components/ui";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { addMetricAction, deleteMetricAction } from "@/app/actions";

const SUGGESTED = ["ad spend $", "bot starts", "top-ups", "buyers", "revenue DA", "profit DA", "messenger chats", "followers"];

export default async function MetricsPage() {
  await requireAuth();
  const all = await listMetrics();
  const names = Array.from(new Set(all.map((m) => m.name))).sort();

  return (
    <Shell active="/metrics">
      <h1 className="h1 mb-4">Metrics</h1>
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
        <div className="grid gap-4 lg:grid-cols-2">
          {names.map((name) => {
            const series = all.filter((m) => m.name === name);
            const total = series.reduce((s, m) => s + m.value, 0);
            return (
              <section key={name} className="card">
                <div className="mb-2 flex items-baseline justify-between">
                  <h2 className="h2">{name}</h2>
                  <span className="text-xs text-muted">total {Math.round(total * 100) / 100} · {series.length} entries</span>
                </div>
                <LineChart points={series.slice(-30)} />
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-semibold text-muted">Entries</summary>
                  <ul className="mt-2 divide-y divide-line text-sm">
                    {[...series].reverse().slice(0, 60).map((m) => (
                      <li key={m.id} className="flex items-center gap-3 py-1.5">
                        <span className="w-24 text-muted">{m.date}</span>
                        <span className="w-20 font-semibold">{m.value}</span>
                        <span className="flex-1 truncate text-muted" dir="auto">{m.note}</span>
                        <form action={deleteMetricAction}>
                          <input type="hidden" name="id" value={m.id} />
                          <ConfirmButton message="Delete this entry?" className="text-xs text-muted hover:text-brand">✕</ConfirmButton>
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
        <Empty>Log one number per day (ad spend, bot starts, buyers, revenue). Charts appear here.</Empty>
      )}
    </Shell>
  );
}
