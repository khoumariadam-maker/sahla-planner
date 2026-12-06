import Link from "next/link";
import { ArrowRight, CalendarClock, CircleCheck, PartyPopper, Repeat, Sunrise, Timer } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { listProjects, listTasks, todayView } from "@/lib/data";
import { fmtDay, minutesLabel } from "@/lib/dates";
import { SAHLA } from "@/lib/types";
import { AREA_ICONS } from "@/lib/area-style";
import { Empty, PageHeader, lookups } from "@/components/ui";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { HabitToggle, StreakBadge, type HabitView } from "@/components/habits";
import { FocusTimer } from "@/components/timer";
import { BalanceBar } from "@/components/balance";

export default async function TodayPage() {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const [v, projects, openAll] = await Promise.all([todayView(areaId), listProjects(), listTasks({ openOnly: true })]);
  const lk = lookups(projects, areas);
  const areaMap = new Map(areas.map((a) => [a.id, a]));
  // Sahla first, then the other areas in their order
  const order = areas.map((a) => a.id);
  const groups = order
    .map((id) => ({ area: areaMap.get(id)!, tasks: v.relevant.filter((t) => t.areaId === id) }))
    .filter((g) => g.tasks.length);
  const habits: HabitView[] = v.habits.map((h) => {
    const a = areaMap.get(h.habit.areaId);
    return { id: h.habit.id, name: h.habit.name, icon: h.habit.icon, color: a?.color ?? "#0A0A0A", areaName: a?.name ?? "", kind: h.habit.kind,
      frequency: h.habit.frequency, target: h.habit.target, dates: Array.from(h.dates), streak: h.streak, best: h.best, weekCount: h.weekCount, weekTarget: h.weekTarget };
  });
  const todayMinutes = v.balance.sessions.filter((s) => s.date === v.today).reduce((a, s) => a + s.minutes, 0);
  const total = v.relevant.length + v.doneToday.length;
  const pct = total ? Math.round((v.doneToday.length / total) * 100) : 0;

  return (
    <>
      <PageHeader title="Today" sub={fmtDay(v.today, { weekday: "long", day: "numeric", month: "long" })} area={area}>
        <span className="chip bg-mist py-1 text-xs text-neutral-700"><CircleCheck className="h-3.5 w-3.5" /> {v.doneToday.length}/{total} done</span>
        <span className="chip bg-mist py-1 text-xs text-neutral-700"><Timer className="h-3.5 w-3.5" /> {minutesLabel(todayMinutes)} focus</span>
      </PageHeader>

      <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-mist">
        <div className="h-full origin-left animate-grow-x rounded-full bg-ink transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>

      <div className="mb-6">
        <QuickAdd projects={projects.map((p) => ({ id: p.id, name: p.name }))} areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} areaId={areaId} autoFocus />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {groups.length ? groups.map((g, gi) => {
            const Icon = AREA_ICONS[g.area.icon];
            return (
              <section key={g.area.id} className="card animate-fade-up" style={{ animationDelay: `${gi * 70}ms`, borderTop: `3px solid ${g.area.color}` }}>
                <h2 className="h2 mb-1">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg text-white" style={{ background: g.area.color }}>{Icon && <Icon className="h-3.5 w-3.5" />}</span>
                  {g.area.name}
                  {g.area.id === SAHLA && <span className="chip bg-brand text-white">first</span>}
                  <span className="chip bg-mist text-muted">{g.tasks.length}</span>
                </h2>
                <TaskList tasks={g.tasks} projects={lk.projects} areas={lk.areas} showArea={false} back="/today" celebrateWhenEmpty />
              </section>
            );
          }) : (
            <div className="card">
              <Empty icon={PartyPopper}>Nothing due today{area ? ` in ${area.name}` : ""}. Add something above, or pull a task from <Link href="/tasks" className="font-semibold text-ink underline">your list</Link>.</Empty>
            </div>
          )}

          {v.upcoming.length > 0 && (
            <section className="card animate-fade-up" style={{ animationDelay: "200ms" }}>
              <h2 className="h2 mb-1"><CalendarClock className="h-4 w-4" /> Next 3 days</h2>
              <TaskList tasks={v.upcoming} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back="/today" />
            </section>
          )}

          {v.doneToday.length > 0 && (
            <details className="card">
              <summary className="h2 cursor-pointer select-none"><CircleCheck className="h-4 w-4" /> Done today <span className="chip bg-mist text-muted">{v.doneToday.length}</span></summary>
              <div className="mt-2"><TaskList tasks={v.doneToday} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back="/today" /></div>
            </details>
          )}
        </div>

        <div className="space-y-5">
          <section className="card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="h2"><Repeat className="h-4 w-4" /> Habits</h2>
              <Link href="/habits" className="flex items-center gap-1 text-xs font-semibold text-muted transition hover:gap-1.5 hover:text-ink">All <ArrowRight className="h-3 w-3" /></Link>
            </div>
            {habits.length ? (
              <div className="space-y-2.5">
                {habits.map((h) => (
                  <div key={h.id} className="flex items-center gap-3">
                    <HabitToggle h={h} allIds={habits.filter((x) => x.kind === "manual").map((x) => x.id)} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold" dir="auto">{h.name}</p>
                      <p className="text-[11px] text-muted">{h.frequency === "weekly" ? `${h.weekCount}/${h.target} this week` : h.areaName}</p>
                    </div>
                    <StreakBadge n={h.streak} unit={h.frequency === "daily" ? "day" : "wk"} />
                  </div>
                ))}
              </div>
            ) : (
              <Empty icon={Repeat}><Link href="/habits" className="font-semibold text-ink underline">Create habits</Link> to check them here.</Empty>
            )}
          </section>
          <section className="card">
            <h2 className="h2 mb-3"><Sunrise className="h-4 w-4" /> Focus</h2>
            <FocusTimer areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} tasks={openAll.map((t) => ({ id: t.id, title: t.title, areaId: t.areaId }))} />
          </section>
          <section className="card">
            <h2 className="h2 mb-3">Week balance</h2>
            <BalanceBar b={v.balance} compact />
          </section>
        </div>
      </div>
    </>
  );
}
