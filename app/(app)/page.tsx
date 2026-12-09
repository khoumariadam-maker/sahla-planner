import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { listProjects, listTasks, overview } from "@/lib/data";
import { fmtDay, hourNow } from "@/lib/dates";
import { LABELS, SAHLA } from "@/lib/types";
import { ActivityBars, AreaDot, Empty, LineChart, Ring, SectionHeader, lookups } from "@/components/ui";
import { RollingNumber, SubmitButton } from "@/components/client";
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

export default async function Dashboard() {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const [o, allProjects, openAll] = await Promise.all([overview(areaId), listProjects(), listTasks({ openOnly: true })]);
  const lk = lookups(allProjects, areas);
  const areaMap = new Map(areas.map((a) => [a.id, a]));
  const weekTotal = o.doneThisWeek.length + o.counts.open;
  const weekPct = weekTotal ? Math.round((o.doneThisWeek.length / weekTotal) * 100) : 0;
  const todayTotal = o.doneToday + o.todayTasks.length;
  const segments = Math.min(12, todayTotal);
  const filled = todayTotal ? Math.round((o.doneToday / todayTotal) * segments) : 0;
  const stats = [
    { label: "Open", value: o.counts.open, href: "/tasks" },
    { label: "In progress", value: o.counts.doing, href: "/tasks?status=doing" },
    { label: "Overdue", value: o.counts.overdue, alert: o.counts.overdue > 0, href: "/tasks" },
    { label: "Done this week", value: o.counts.doneThisWeek, href: "/tasks?status=done" },
  ];
  const habitViews: HabitView[] = o.habits.map((h) => {
    const a = areaMap.get(h.habit.areaId);
    return { id: h.habit.id, name: h.habit.name, icon: h.habit.icon, color: a?.color ?? "#0A0A0A", areaName: a?.name ?? "", kind: h.habit.kind,
      frequency: h.habit.frequency, target: h.habit.target, dates: Array.from(h.dates), streak: h.streak, best: h.best, weekCount: h.weekCount, weekTarget: h.weekTarget };
  });
  const manualIds = habitViews.filter((x) => x.kind === "manual").map((x) => x.id);
  const active = o.perProject.filter((p) => p.project.status !== "done");
  // Sahla first: when looking at all areas, Sahla's focus tasks come first
  const focus = areaId === "all" ? [...o.focus.filter((t) => t.areaId === SAHLA), ...o.focus.filter((t) => t.areaId !== SAHLA)] : o.focus;
  const summary = [
    o.todayTasks.length ? `${o.todayTasks.length} task${o.todayTasks.length > 1 ? "s" : ""} due today` : "Nothing due today",
    o.counts.overdue ? `${o.counts.overdue} overdue` : "",
    o.habitsToday.due ? `${o.habitsToday.done} of ${o.habitsToday.due} habits done` : "",
  ].filter(Boolean).join(" · ");

  return (
    <>
      {/* Day header: flat, no decoration, the numbers carry it */}
      <section className="mb-6 rounded-2xl bg-ink px-6 py-6 text-white sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-white/50">
              {fmtDay(o.today, { weekday: "long", day: "numeric", month: "long" })}
              {area && <span className="ms-2 inline-flex items-center gap-1.5 text-white/70"><AreaDot color={area.color} size={6} /> {area.name}</span>}
            </p>
            <h1 className="mt-1.5 text-[28px] font-black leading-tight tracking-[-0.03em] sm:text-[34px]">{greeting()}{o.settings.name ? `, ${o.settings.name}` : ""}</h1>
            <p className="mt-1.5 text-sm text-white/60">{summary}</p>
            <Link href="/today" className="group mt-5 inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-ink transition duration-160 ease-out hover:bg-white/90 active:scale-[.97]">
              Plan my day <ArrowRight className="h-4 w-4 transition-transform duration-160 ease-out group-hover:translate-x-0.5" />
            </Link>
          </div>
          <dl className="flex flex-wrap gap-x-9 gap-y-5">
            <div>
              <dt className="text-[11px] font-medium text-white/45">Today</dt>
              <dd className="mt-1 text-[28px] font-semibold leading-none tracking-[-0.02em]">
                <RollingNumber value={o.doneToday} /><span className="text-white/35">/{todayTotal}</span>
              </dd>
              {segments > 0 && (
                <div className="mt-2.5 flex gap-[3px]" aria-hidden>
                  {Array.from({ length: segments }, (_, i) => (
                    <span key={i} className={`h-1 w-3 rounded-full transition-colors duration-240 ${i < filled ? "bg-white" : "bg-white/15"}`} />
                  ))}
                </div>
              )}
            </div>
            <div>
              <dt className="text-[11px] font-medium text-white/45">Streak</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-[28px] font-semibold leading-none tracking-[-0.02em]">
                <RollingNumber value={o.streak} />
                <Flame className={`h-5 w-5 ${o.streak ? "text-brand" : "text-white/25"}`} strokeWidth={2.2} />
              </dd>
              <p className="mt-2 text-[11px] text-white/40">day{o.streak === 1 ? "" : "s"} in a row</p>
            </div>
            <div className="flex items-center gap-3">
              <Ring percent={weekPct} size={52} stroke={5} color="#FFFFFF" track="rgba(255,255,255,.14)" delay={150}
                label={<span className="text-[11px] font-semibold text-white">{weekPct}%</span>} />
              <div>
                <dt className="text-[11px] font-medium text-white/45">This week</dt>
                <dd className="mt-0.5 text-sm font-medium text-white/80">{o.doneThisWeek.length} of {weekTotal} done</dd>
              </div>
            </div>
          </dl>
        </div>
      </section>

      <div className="mb-6">
        <QuickAdd projects={allProjects.map((p) => ({ id: p.id, name: p.name }))} areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} areaId={areaId} />
      </div>

      {/* One strip instead of four boxed cards */}
      <div className="cells mb-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-paper sm:grid-cols-4 [&>*:nth-child(3)]:max-sm:border-s-0 [&>*:nth-child(n+3)]:max-sm:border-t [&>*:nth-child(n+3)]:max-sm:border-line">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="group px-5 py-4 transition-colors duration-160 hover:bg-[#FCFCFC]">
            <p className="flex items-center justify-between text-xs font-medium text-muted">
              {s.label}
              <ArrowRight className="h-3 w-3 -translate-x-1 opacity-0 transition duration-160 ease-out group-hover:translate-x-0 group-hover:opacity-100" />
            </p>
            <p className={`mt-1.5 text-[28px] font-semibold leading-none tracking-[-0.02em] ${s.alert ? "text-brand" : ""}`}><RollingNumber value={s.value} /></p>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card lg:col-span-3">
          <SectionHeader title="Focus time this week" href="/settings" link="Change target" className="mb-2" />
          <BalanceBar b={o.balance} />
        </section>

        <section className="card lg:col-span-2">
          <SectionHeader title={<span className="flex items-center gap-2">{area && <AreaDot color={area.color} />}Focus</span>} count={focus.length} href="/tasks" link="All tasks" className="mb-1.5" />
          <TaskList tasks={focus} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back="/" celebrateWhenEmpty
            empty={<Empty>Nothing urgent. Pick something from “Next up”.</Empty>} />
          {o.nextUp.length > 0 && (
            <>
              <p className="label mb-1 mt-5">Next up</p>
              <TaskList tasks={o.nextUp} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back="/" />
            </>
          )}
        </section>

        <section className="card">
          <SectionHeader title="Focus timer" className="mb-4" />
          <FocusTimer areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} tasks={openAll.map((t) => ({ id: t.id, title: t.title, areaId: t.areaId }))} />
        </section>

        <section className="card lg:col-span-2">
          <SectionHeader title="Habits today" count={`${o.habitsToday.done}/${o.habitsToday.due}`} href="/habits" />
          {habitViews.length ? (
            <div className="grid gap-x-6 sm:grid-cols-2">
              {habitViews.map((h) => (
                <div key={h.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0">
                  <HabitToggle h={h} allIds={manualIds} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium" dir="auto">{h.name}</p>
                    <p className="text-xs text-muted">{h.frequency === "daily" ? `${h.streak} day streak` : `${h.weekCount} of ${h.target} this week`}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty><Link href="/habits" className="font-medium text-ink underline decoration-neutral-300 underline-offset-2">Add your first habit</Link></Empty>
          )}
        </section>

        <section className="card">
          <SectionHeader title="Goals" href="/goals" />
          {o.goals.length ? (
            <ul className="space-y-3.5">
              {o.goals.slice(0, 4).map((g, i) => {
                const a = areaMap.get(g.goal.areaId);
                return (
                  <li key={g.goal.id}>
                    <Link href="/goals" className="group flex items-center gap-3">
                      <Ring percent={g.percent} size={40} stroke={4} delay={i * 80} color={a?.color} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium transition-colors group-hover:text-ink" dir="auto">{g.goal.title}</p>
                        <p className="text-xs text-muted">
                          <span className={g.onTrack ? "" : "font-medium text-brand"}>{g.onTrack ? "On track" : "Behind"}</span> · {g.daysLeft}d left
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty><Link href="/goals" className="font-medium text-ink underline decoration-neutral-300 underline-offset-2">Set a goal</Link> for this quarter.</Empty>
          )}
        </section>

        <section className="card lg:col-span-2">
          <SectionHeader title="Last 14 days" className="mb-4">
            <span className="text-xs text-muted">{o.activity.reduce((a, d) => a + d.done, 0)} tasks done</span>
          </SectionHeader>
          <ActivityBars data={o.activity} />
        </section>

        <section className="card">
          <SectionHeader title="Log" href="/log" />
          <form action={addLogAction} className="mb-4 flex gap-2">
            <input type="hidden" name="redirect" value="/" />
            <input name="text" required placeholder="What happened today?" className="input" dir="auto" />
            <SubmitButton>Log</SubmitButton>
          </form>
          {o.recentLogs.length ? (
            <ol className="relative space-y-3 border-s border-line ps-4">
              {o.recentLogs.slice(0, 4).map((l) => (
                <li key={l.id} className="relative text-sm">
                  <span className="absolute -start-[20.5px] top-[7px] h-[7px] w-[7px] rounded-full ring-[3px] ring-paper" style={{ background: areaMap.get(l.areaId)?.color ?? "#0A0A0A" }} />
                  <p className="leading-snug" dir="auto">{l.text}</p>
                  <p className="mt-0.5 text-xs text-muted">{fmtDay(l.date)} · {LABELS[l.author]}</p>
                </li>
              ))}
            </ol>
          ) : (
            <Empty>One line a day becomes your history.</Empty>
          )}
        </section>

        <section className={`card ${o.latestMetrics.length ? "lg:col-span-2" : "lg:col-span-3"}`}>
          <SectionHeader title="Projects" count={active.length} href="/projects" link="Manage" />
          {active.length ? (
            <div className="grid gap-x-6 sm:grid-cols-2">
              {active.slice(0, 6).map((p, i) => (
                <Link key={p.project.id} href={`/projects/${p.project.id}`} className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors duration-160 hover:bg-mist/70">
                  <Ring percent={p.percent} size={36} stroke={3.5} delay={i * 70} color={areaMap.get(p.project.areaId)?.color} label={<span className="text-[9px] font-semibold">{p.percent}</span>} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium" dir="auto">{p.project.name}</p>
                    <p className="text-xs text-muted">{areaId === "all" ? `${areaMap.get(p.project.areaId)?.name ?? ""} · ` : ""}{p.open} open · {p.done} done</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <Empty><Link href="/projects" className="font-medium text-ink underline decoration-neutral-300 underline-offset-2">Create a project</Link></Empty>
          )}
        </section>

        {o.latestMetrics.length > 0 && (
          <section className="card">
            <SectionHeader title="Metrics" href="/metrics" link="Add / view" />
            <ul className="divide-y divide-line">
              {o.latestMetrics.slice(0, 3).map((m) => {
                const prev = m.series[m.series.length - 2]?.value;
                const diff = prev !== undefined ? Math.round((m.latest.value - prev) * 100) / 100 : null;
                const c = areaMap.get(m.latest.areaId)?.color ?? "#0A0A0A";
                return (
                  <li key={m.name} className="grid grid-cols-[1fr_96px] items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-xs text-muted">{m.name}</p>
                      <p className="flex items-baseline gap-2">
                        <span className="text-xl font-semibold tabular-nums tracking-[-0.02em]"><RollingNumber value={m.latest.value} /></span>
                        {diff !== null && diff !== 0 && <span className={`text-xs font-medium tabular-nums ${diff > 0 ? "text-neutral-500" : "text-brand"}`}>{diff > 0 ? "+" : "−"}{Math.abs(diff)}</span>}
                      </p>
                    </div>
                    <LineChart points={m.series.slice(-14)} height={44} color={c} />
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
