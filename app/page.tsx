import Link from "next/link";
import { AlertTriangle, ArrowRight, CircleCheck, Flame, ListTodo, Loader, NotebookPen, Timer, TrendingUp } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { overview, listProjects } from "@/lib/data";
import { fmtDay, hourNow } from "@/lib/dates";
import { ActivityBars, Donut, Empty, LineChart, Ring, Shell, TaskRow } from "@/components/ui";
import { CountUp, SubmitButton } from "@/components/client";
import { QuickAdd } from "@/components/quick-add";
import { FocusTimer } from "@/components/timer";
import { addLogAction } from "@/app/actions";
import { LABELS } from "@/lib/types";

function greeting() {
  const h = hourNow();
  return h < 5 ? "Working late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default async function Dashboard() {
  await requireAuth();
  const [o, projects] = await Promise.all([overview(), listProjects()]);
  const pmap = new Map(projects.map((p) => [p.id, p]));
  const weekTotal = o.doneThisWeek.length + o.counts.open;
  const weekPct = weekTotal ? Math.round((o.doneThisWeek.length / weekTotal) * 100) : 0;
  const stats = [
    { label: "Open", value: o.counts.open, icon: ListTodo, href: "/tasks" },
    { label: "In progress", value: o.counts.doing, icon: Loader, href: "/tasks?status=doing" },
    { label: "Overdue", value: o.counts.overdue, icon: AlertTriangle, alert: o.counts.overdue > 0, href: "/tasks" },
    { label: "Done this week", value: o.counts.doneThisWeek, icon: CircleCheck, href: "/tasks?status=done" },
  ];
  const active = o.perProject.filter((p) => p.project.status !== "done");

  return (
    <Shell active="/">
      {/* hero */}
      <section className="relative mb-5 overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-lift sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-white/5 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-white/60">{fmtDay(o.today, { weekday: "long", day: "numeric", month: "long" })}</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{greeting()} 👋</h1>
            <p className="mt-2 max-w-md text-sm text-white/70">
              {o.todayTasks.length ? `${o.todayTasks.length} task${o.todayTasks.length > 1 ? "s" : ""} due today` : "Nothing due today"}
              {o.counts.overdue ? ` · ${o.counts.overdue} overdue` : ""}
              {o.doneToday ? ` · ${o.doneToday} done already` : ""}.
            </p>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1.5">
                <Flame className={`h-7 w-7 ${o.streak ? "animate-flicker text-brand" : "text-white/30"}`} />
                <span className="text-4xl font-black tabular-nums"><CountUp value={o.streak} /></span>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">day streak</p>
            </div>
            <div className="h-14 w-px bg-white/10" />
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-white p-1">
                <Ring percent={weekPct} size={64} stroke={7} delay={200} />
              </div>
              <p className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-white/50">this<br />week</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mb-6"><QuickAdd projects={projects.map((p) => ({ id: p.id, name: p.name }))} /></div>

      <div className="stagger mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, i) => (
          <Link key={s.label} href={s.href} style={{ ["--i" as string]: i } as React.CSSProperties} className={`card card-hover group ${s.alert ? "border-brand/40 bg-brand/[.03]" : ""}`}>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-muted">{s.label}</p>
              <span className={`flex h-8 w-8 items-center justify-center rounded-xl transition group-hover:scale-110 ${s.alert ? "bg-brand text-white" : "bg-mist text-neutral-500"}`}>
                <s.icon className="h-4 w-4" />
              </span>
            </div>
            <p className={`mt-2 text-3xl font-black tabular-nums ${s.alert ? "text-brand" : ""}`}><CountUp value={s.value} /></p>
          </Link>
        ))}
      </div>

      <div className="stagger grid gap-5 lg:grid-cols-3">
        <section className="card lg:col-span-2" style={{ ["--i" as string]: 0 } as React.CSSProperties}>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="h2"><span className="h-2 w-2 rounded-full bg-brand" /> Focus</h2>
            <Link href="/tasks" className="flex items-center gap-1 text-xs font-semibold text-muted transition hover:gap-1.5 hover:text-ink">All tasks <ArrowRight className="h-3 w-3" /></Link>
          </div>
          {o.focus.length ? (
            o.focus.map((t, i) => <TaskRow key={t.id} i={i} task={t} project={t.projectId ? pmap.get(t.projectId) : null} redirectTo="/" />)
          ) : (
            <Empty icon={CircleCheck}>Nothing urgent. Pick something from “Next up”.</Empty>
          )}
          {o.nextUp.length > 0 && (
            <>
              <h3 className="label mb-1 mt-4">Next up</h3>
              {o.nextUp.map((t, i) => <TaskRow key={t.id} i={i + o.focus.length} task={t} project={t.projectId ? pmap.get(t.projectId) : null} redirectTo="/" />)}
            </>
          )}
        </section>

        <section className="card" style={{ ["--i" as string]: 1 } as React.CSSProperties}>
          <h2 className="h2 mb-3"><Timer className="h-4 w-4" /> Focus timer</h2>
          <FocusTimer />
        </section>

        <section className="card lg:col-span-2" style={{ ["--i" as string]: 2 } as React.CSSProperties}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="h2"><TrendingUp className="h-4 w-4" /> Last 14 days</h2>
            <span className="text-xs text-muted">{o.activity.reduce((a, d) => a + d.done, 0)} tasks done</span>
          </div>
          <ActivityBars data={o.activity} />
        </section>

        <section className="card" style={{ ["--i" as string]: 3 } as React.CSSProperties}>
          <h2 className="h2 mb-4">All tasks</h2>
          <Donut counts={o.statusCounts} />
        </section>

        <section className="card lg:col-span-2" style={{ ["--i" as string]: 4 } as React.CSSProperties}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="h2">Projects</h2>
            <Link href="/projects" className="flex items-center gap-1 text-xs font-semibold text-muted transition hover:gap-1.5 hover:text-ink">Manage <ArrowRight className="h-3 w-3" /></Link>
          </div>
          {active.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {active.slice(0, 6).map((p, i) => (
                <Link key={p.project.id} href={`/projects/${p.project.id}`} className="flex items-center gap-3 rounded-xl border border-line p-3 transition hover:border-neutral-300 hover:bg-mist/50">
                  <Ring percent={p.percent} size={48} stroke={5} delay={i * 80} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold" dir="auto">{p.project.name}</p>
                    <p className="text-xs text-muted">{p.open} open · {p.done} done</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <Empty><Link href="/projects" className="font-semibold text-ink underline">Create your first project</Link></Empty>
          )}
        </section>

        <section className="card" style={{ ["--i" as string]: 5 } as React.CSSProperties}>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="h2"><NotebookPen className="h-4 w-4" /> Log</h2>
            <Link href="/log" className="text-xs font-semibold text-muted hover:text-ink">All</Link>
          </div>
          <form action={addLogAction} className="mb-3 flex gap-2">
            <input type="hidden" name="redirect" value="/" />
            <input name="text" required placeholder="What happened today?" className="input" dir="auto" />
            <SubmitButton>Log</SubmitButton>
          </form>
          {o.recentLogs.length ? (
            <ol className="relative space-y-3 border-s border-line ps-4">
              {o.recentLogs.slice(0, 5).map((l) => (
                <li key={l.id} className="relative text-sm">
                  <span className={`absolute -start-[21px] top-1.5 h-2 w-2 rounded-full ring-4 ring-paper ${l.author === "owner" ? "bg-ink" : "bg-brand"}`} />
                  <p className="leading-snug" dir="auto">{l.text}</p>
                  <p className="text-[11px] text-muted">{fmtDay(l.date)} · {LABELS[l.author]}</p>
                </li>
              ))}
            </ol>
          ) : (
            <Empty icon={NotebookPen}>One line a day becomes your history.</Empty>
          )}
        </section>

        {o.latestMetrics.length > 0 && (
          <section className="card lg:col-span-3" style={{ ["--i" as string]: 6 } as React.CSSProperties}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="h2">Metrics</h2>
              <Link href="/metrics" className="text-xs font-semibold text-muted hover:text-ink">Add / view</Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {o.latestMetrics.slice(0, 4).map((m) => {
                const prev = m.series[m.series.length - 2]?.value;
                const diff = prev !== undefined ? m.latest.value - prev : null;
                return (
                  <div key={m.name} className="rounded-xl border border-line p-3">
                    <p className="text-xs font-semibold text-muted">{m.name}</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-black tabular-nums">{m.latest.value}</span>
                      {diff !== null && diff !== 0 && (
                        <span className={`text-xs font-bold ${diff > 0 ? "text-ink" : "text-brand"}`}>{diff > 0 ? "▲" : "▼"} {Math.abs(Math.round(diff * 100) / 100)}</span>
                      )}
                    </div>
                    <LineChart points={m.series.slice(-14)} height={60} />
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </Shell>
  );
}
