import Link from "next/link";
import { requireAuth } from "@/lib/session";
import { listProjects, overview } from "@/lib/data";
import { Bar, Empty, LineChart, Shell, TaskRow } from "@/components/ui";
import { QuickTask } from "@/components/forms";
import { addLogAction } from "@/app/actions";
import { SubmitButton } from "@/components/client";
import { LABELS } from "@/lib/types";

export default async function Dashboard() {
  await requireAuth();
  const [o, projects] = await Promise.all([overview(), listProjects()]);
  const pmap = new Map(projects.map((p) => [p.id, p]));
  const stats = [
    { label: "Open tasks", value: o.counts.open },
    { label: "Doing", value: o.counts.doing },
    { label: "Blocked", value: o.counts.blocked, alert: o.counts.blocked > 0 },
    { label: "Overdue", value: o.counts.overdue, alert: o.counts.overdue > 0 },
    { label: "Done this week", value: o.counts.doneThisWeek },
  ];
  const date = new Date(o.today + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <Shell active="/">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">{date}</p>
          <h1 className="h1">Dashboard</h1>
        </div>
        <Link href="/tasks" className="btn-ghost">All tasks →</Link>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className={`card ${s.alert ? "border-brand" : ""}`}>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{s.label}</p>
            <p className={`mt-1 text-3xl font-black ${s.alert ? "text-brand" : ""}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="card mb-6">
        <QuickTask projects={projects} redirectTo="/" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="h2">Focus</h2>
            <span className="hidden text-xs text-muted sm:inline">doing · overdue · due in 7 days</span>
          </div>
          {o.focus.length ? (
            o.focus.map((t) => <TaskRow key={t.id} task={t} project={t.projectId ? pmap.get(t.projectId) : null} redirectTo="/" />)
          ) : (
            <Empty>Nothing urgent.</Empty>
          )}
          {o.nextUp.length > 0 && (
            <>
              <h3 className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Next up</h3>
              {o.nextUp.map((t) => <TaskRow key={t.id} task={t} project={t.projectId ? pmap.get(t.projectId) : null} redirectTo="/" />)}
            </>
          )}
        </section>

        <section className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="h2">Projects</h2>
            <Link href="/projects" className="text-xs font-semibold text-muted hover:text-ink">Manage</Link>
          </div>
          {o.perProject.filter((p) => p.project.status !== "done").length ? (
            <ul className="space-y-3">
              {o.perProject.filter((p) => p.project.status !== "done").map((p) => (
                <li key={p.project.id}>
                  <Link href={`/projects/${p.project.id}`} className="mb-1 flex justify-between text-sm font-semibold hover:underline">
                    <span className="truncate" dir="auto">{p.project.name}</span>
                    <span className="text-muted">{p.done}/{p.total}</span>
                  </Link>
                  <Bar percent={p.percent} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty><Link href="/projects" className="underline">Create your first project</Link></Empty>
          )}
        </section>

        <section className="card lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="h2">Daily log</h2>
            <Link href="/log" className="text-xs font-semibold text-muted hover:text-ink">All entries</Link>
          </div>
          <form action={addLogAction} className="mb-3 flex gap-2">
            <input type="hidden" name="redirect" value="/" />
            <input name="text" required placeholder="What happened today?" className="input" dir="auto" />
            <SubmitButton>Log</SubmitButton>
          </form>
          {o.recentLogs.length ? (
            <ul className="space-y-2">
              {o.recentLogs.slice(0, 6).map((l) => (
                <li key={l.id} className="flex gap-3 text-sm">
                  <span className="w-20 shrink-0 text-muted">{l.date.slice(5)}</span>
                  <span className="min-w-0 flex-1" dir="auto">{l.text}</span>
                  <span className="shrink-0 text-xs text-muted">{LABELS[l.author]}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No log entries yet.</Empty>
          )}
        </section>

        <section className="card">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="h2">Metrics</h2>
            <Link href="/metrics" className="text-xs font-semibold text-muted hover:text-ink">Add / view</Link>
          </div>
          {o.latestMetrics.length ? (
            <ul className="space-y-4">
              {o.latestMetrics.slice(0, 4).map((m) => (
                <li key={m.name}>
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold">{m.name}</span>
                    <span className="font-black">{m.latest.value}</span>
                  </div>
                  <LineChart points={m.series.slice(-14)} height={70} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Track ad spend, bot starts, sales…</Empty>
          )}
        </section>
      </div>
    </Shell>
  );
}
