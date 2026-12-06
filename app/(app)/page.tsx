import Link from "next/link";
import { AlertTriangle, ArrowRight, CircleCheck, Flame, Goal, ListTodo, Loader, NotebookPen, Repeat, Scale, Timer, TrendingUp } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { listProjects, listTasks, overview } from "@/lib/data";
import { fmtDay, hourNow } from "@/lib/dates";
import { LABELS, SAHLA } from "@/lib/types";
import { ActivityBars, Donut, Empty, LineChart, Ring, lookups } from "@/components/ui";
import { CountUp, SubmitButton } from "@/components/client";
import { QuickAdd } from "@/components/quick-add";
import { FocusTimer } from "@/components/timer";
import { TaskList } from "@/components/task-list";
import { HabitToggle, type HabitView } from "@/components/habits";
import { BalanceBar } from "@/components/balance";
import { addLogAction } from "@/app/actions";

function greeting() {
  const h = hourNow();
  return h < 5 ? "Working late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
const S = (i: number) => ({ ["--i" as string]: i }) as React.CSSProperties;

export default async function Dashboard() {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const [o, allProjects, openAll] = await Promise.all([overview(areaId), listProjects(), listTasks({ openOnly: true })]);
  const lk = lookups(allProjects, areas);
  const areaMap = new Map(areas.map((a) => [a.id, a]));
  const weekTotal = o.doneThisWeek.length + o.counts.open;
  const weekPct = weekTotal ? Math.round((o.doneThisWeek.length / weekTotal) * 100) : 0;
  const stats = [
    { label: "Open", value: o.counts.open, icon: ListTodo, href: "/tasks" },
    { label: "In progress", value: o.counts.doing, icon: Loader, href: "/tasks?status=doing" },
    { label: "Overdue", value: o.counts.overdue, icon: AlertTriangle, alert: o.counts.overdue > 0, href: "/tasks" },
    { label: "Done this week", value: o.counts.doneThisWeek, icon: CircleCheck, href: "/tasks?status=done" },
  ];
  const habitViews: HabitView[] = o.habits.map((h) => {
    const a = areaMap.get(h.habit.areaId);
    return { id: h.habit.id, name: h.habit.name, icon: h.habit.icon, color: a?.color ?? "#0A0A0A", areaName: a?.name ?? "", kind: h.habit.kind,
      frequency: h.habit.frequency, target: h.habit.target, dates: Array.from(h.dates), streak: h.streak, best: h.best, weekCount: h.weekCount, weekTarget: h.weekTarget };
  });
  const active = o.perProject.filter((p) => p.project.status !== "done");
  // Sahla first: when looking at all areas, Sahla's focus tasks come first
  const focus = areaId === "all" ? [...o.focus.filter((t) => t.areaId === SAHLA), ...o.focus.filter((t) => t.areaId !== SAHLA)] : o.focus;
  const accent = area?.color ?? "#E10600";

  return (
    <>
      <section className="relative mb-5 overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-lift sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 animate-pulse2 rounded-full blur-3xl" style={{ background: `${accent}55` }} />
        <div className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-white/5 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-white/60">{fmtDay(o.today, { weekday: "long", day: "numeric", month: "long" })}{area ? ` · ${area.name}` : ""}</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{greeting()}{o.settings.name ? `, ${o.settings.name}` : ""} 👋</h1>
            <p className="mt-2 max-w-md text-sm text-white/70">
              {o.todayTasks.length ? `${o.todayTasks.length} task${o.todayTasks.length > 1 ? "s" : ""} due today` : "Nothing due today"}
              {o.counts.overdue ? ` · ${o.counts.overdue} overdue` : ""}
              {o.habitsToday.due ? ` · habits ${o.habitsToday.done}/${o.habitsToday.due}` : ""}.
            </p>
            <Link href="/today" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-sm font-bold text-ink transition-all hover:gap-2.5">
              Plan my day <ArrowRight className="h-4 w-4" />
            </Link>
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
              <div className="rounded-full bg-white p-1"><Ring percent={weekPct} size={64} stroke={7} delay={200} /></div>
              <p className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-white/50">this<br />week</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mb-6">
        <QuickAdd projects={allProjects.map((p) => ({ id: p.id, name: p.name }))} areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} areaId={areaId} />
      </div>

      <div className="stagger mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, i) => (
          <Link key={s.label} href={s.href} style={S(i)} className={`card card-hover group ${s.alert ? "border-brand/40 bg-brand/[.03]" : ""}`}>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-muted">{s.label}</p>
              <span className={`flex h-8 w-8 items-center justify-center rounded-xl transition group-hover:rotate-6 group-hover:scale-110 ${s.alert ? "bg-brand text-white" : "bg-mist text-neutral-500"}`}>
                <s.icon className="h-4 w-4" />
              </span>
            </div>
            <p className={`mt-2 text-3xl font-black tabular-nums ${s.alert ? "text-brand" : ""}`}><CountUp value={s.value} /></p>
          </Link>
        ))}
      </div>

      <div className="stagger grid gap-5 lg:grid-cols-3">
        <section className="card lg:col-span-3" style={S(0)}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="h2"><Scale className="h-4 w-4" /> This week’s balance</h2>
            <Link href="/settings" className="text-xs font-semibold text-muted hover:text-ink">Change target</Link>
          </div>
          <BalanceBar b={o.balance} />
        </section>

        <section className="card lg:col-span-2" style={S(1)}>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="h2"><span className="h-2 w-2 rounded-full" style={{ background: accent }} /> Focus</h2>
            <Link href="/tasks" className="flex items-center gap-1 text-xs font-semibold text-muted transition-all hover:gap-1.5 hover:text-ink">All tasks <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <TaskList tasks={focus} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back="/" celebrateWhenEmpty
            empty={<Empty icon={CircleCheck}>Nothing urgent. Pick something from “Next up”.</Empty>} />
          {o.nextUp.length > 0 && (
            <>
              <h3 className="label mb-1 mt-4">Next up</h3>
              <TaskList tasks={o.nextUp} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back="/" />
            </>
          )}
        </section>

        <section className="card" style={S(2)}>
          <h2 className="h2 mb-3"><Timer className="h-4 w-4" /> Focus timer</h2>
          <FocusTimer areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} tasks={openAll.map((t) => ({ id: t.id, title: t.title, areaId: t.areaId }))} />
        </section>

        <section className="card lg:col-span-2" style={S(3)}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="h2"><Repeat className="h-4 w-4" /> Habits today <span className="chip bg-mist text-muted">{o.habitsToday.done}/{o.habitsToday.due}</span></h2>
            <Link href="/habits" className="flex items-center gap-1 text-xs font-semibold text-muted transition-all hover:gap-1.5 hover:text-ink">Habits <ArrowRight className="h-3 w-3" /></Link>
          </div>
          {habitViews.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {habitViews.map((h) => (
                <div key={h.id} className="flex items-center gap-3 rounded-xl border border-line p-2.5">
                  <HabitToggle h={h} allIds={habitViews.filter((x) => x.kind === "manual").map((x) => x.id)} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold" dir="auto">{h.name}</p>
                    <p className="text-[11px] text-muted">{h.frequency === "daily" ? `${h.streak} day streak` : `${h.weekCount}/${h.target} this week`}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty icon={Repeat}><Link href="/habits" className="font-semibold text-ink underline">Add your first habit</Link></Empty>
          )}
        </section>

        <section className="card" style={S(4)}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="h2"><Goal className="h-4 w-4" /> Goals</h2>
            <Link href="/goals" className="text-xs font-semibold text-muted hover:text-ink">All</Link>
          </div>
          {o.goals.length ? (
            <ul className="space-y-3">
              {o.goals.slice(0, 4).map((g, i) => {
                const a = areaMap.get(g.goal.areaId);
                return (
                  <li key={g.goal.id} className="flex items-center gap-3">
                    <Ring percent={g.percent} size={44} stroke={5} delay={i * 90} color={a?.color} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold" dir="auto">{g.goal.title}</p>
                      <p className={`text-[11px] font-medium ${g.onTrack ? "text-muted" : "text-brand"}`}>{g.onTrack ? "On track" : "Behind"} · {g.daysLeft}d left</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty icon={Goal}><Link href="/goals" className="font-semibold text-ink underline">Set a goal</Link> for this quarter.</Empty>
          )}
        </section>

        <section className="card lg:col-span-2" style={S(5)}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="h2"><TrendingUp className="h-4 w-4" /> Last 14 days</h2>
            <span className="text-xs text-muted">{o.activity.reduce((a, d) => a + d.done, 0)} tasks done</span>
          </div>
          <ActivityBars data={o.activity} />
        </section>

        <section className="card" style={S(6)}>
          <h2 className="h2 mb-4">All tasks</h2>
          <Donut counts={o.statusCounts} />
        </section>

        <section className="card lg:col-span-2" style={S(7)}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="h2">Projects</h2>
            <Link href="/projects" className="flex items-center gap-1 text-xs font-semibold text-muted transition-all hover:gap-1.5 hover:text-ink">Manage <ArrowRight className="h-3 w-3" /></Link>
          </div>
          {active.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {active.slice(0, 6).map((p, i) => (
                <Link key={p.project.id} href={`/projects/${p.project.id}`} className="flex items-center gap-3 rounded-xl border border-line p-3 transition hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-soft">
                  <Ring percent={p.percent} size={48} stroke={5} delay={i * 80} color={areaMap.get(p.project.areaId)?.color} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold" dir="auto">{p.project.name}</p>
                    <p className="text-xs text-muted">{areaId === "all" ? `${areaMap.get(p.project.areaId)?.name ?? ""} · ` : ""}{p.open} open · {p.done} done</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <Empty><Link href="/projects" className="font-semibold text-ink underline">Create a project</Link></Empty>
          )}
        </section>

        <section className="card" style={S(8)}>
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
                  <span className="absolute -start-[21px] top-1.5 h-2 w-2 rounded-full ring-4 ring-paper" style={{ background: areaMap.get(l.areaId)?.color ?? "#0A0A0A" }} />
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
          <section className="card lg:col-span-3" style={S(9)}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="h2">Metrics</h2>
              <Link href="/metrics" className="text-xs font-semibold text-muted hover:text-ink">Add / view</Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {o.latestMetrics.slice(0, 4).map((m) => {
                const prev = m.series[m.series.length - 2]?.value;
                const diff = prev !== undefined ? m.latest.value - prev : null;
                const c = areaMap.get(m.latest.areaId)?.color ?? "#0A0A0A";
                return (
                  <div key={m.name} className="rounded-xl border border-line p-3">
                    <p className="text-xs font-semibold text-muted">{m.name}</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-black tabular-nums">{m.latest.value}</span>
                      {diff !== null && diff !== 0 && <span className={`text-xs font-bold ${diff > 0 ? "text-ink" : "text-brand"}`}>{diff > 0 ? "▲" : "▼"} {Math.abs(Math.round(diff * 100) / 100)}</span>}
                    </div>
                    <LineChart points={m.series.slice(-14)} height={60} color={c} />
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
