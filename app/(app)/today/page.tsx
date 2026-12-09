import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { listProjects, listTasks, todayView } from "@/lib/data";
import { fmtDay, minutesLabel } from "@/lib/dates";
import { SAHLA } from "@/lib/types";
import { AreaDot, Empty, PageHeader, SectionHeader, lookups } from "@/components/ui";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { HabitToggle, StreakBadge, type HabitView } from "@/components/habits";
import { FocusTimer } from "@/components/timer";
import { BalanceBar } from "@/components/balance";
import { ProgressLine } from "@/components/progress";

export default async function TodayPage() {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const [v, projects, openAll] = await Promise.all([todayView(areaId), listProjects(), listTasks({ openOnly: true })]);
  const lk = lookups(projects, areas);
  const areaMap = new Map(areas.map((a) => [a.id, a]));
  // Sahla first, then the other areas in their order
  const groups = areas
    .map((a) => ({ area: areaMap.get(a.id)!, tasks: v.relevant.filter((t) => t.areaId === a.id) }))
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
        <div className="flex items-center gap-4 text-[13px] text-muted">
          <span><b className="font-semibold tabular-nums text-ink">{v.doneToday.length}</b> of {total} done</span>
          <span className="h-3 w-px bg-line" />
          <span><b className="font-semibold tabular-nums text-ink">{minutesLabel(todayMinutes)}</b> focus</span>
        </div>
      </PageHeader>

      <ProgressLine percent={pct} className="mb-6" />

      <div className="mb-7">
        <QuickAdd projects={projects.map((p) => ({ id: p.id, name: p.name }))} areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} areaId={areaId} autoFocus />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {groups.length ? groups.map((g) => (
            <section key={g.area.id} className="card pb-3">
              <SectionHeader className="mb-1.5" count={g.tasks.length}
                title={<span className="flex items-center gap-2"><AreaDot color={g.area.color} />{g.area.name}{g.area.id === SAHLA && <span className="text-xs font-medium text-brand">first</span>}</span>} />
              <TaskList tasks={g.tasks} projects={lk.projects} areas={lk.areas} showArea={false} back="/today" celebrateWhenEmpty />
            </section>
          )) : (
            <div className="card">
              <Empty>Nothing due today{area ? ` in ${area.name}` : ""}. Add something above, or pull a task from <Link href="/tasks" className="font-medium text-ink underline decoration-neutral-300 underline-offset-2">your list</Link>.</Empty>
            </div>
          )}

          {v.upcoming.length > 0 && (
            <section className="card pb-3">
              <SectionHeader title="Next 3 days" count={v.upcoming.length} className="mb-1.5" />
              <TaskList tasks={v.upcoming} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back="/today" />
            </section>
          )}

          {v.doneToday.length > 0 && (
            <details className="card group/d pb-3">
              <summary className="h2 cursor-pointer select-none rounded-md">
                <ChevronRight className="h-4 w-4 text-neutral-400 transition-transform duration-160 ease-out group-open/d:rotate-90" />
                Done today <span className="count">{v.doneToday.length}</span>
              </summary>
              <div className="mt-2"><TaskList tasks={v.doneToday} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back="/today" /></div>
            </details>
          )}
        </div>

        <div className="space-y-5">
          <section className="card">
            <SectionHeader title="Habits" href="/habits" />
            {habits.length ? (
              <div className="divide-y divide-line">
                {habits.map((h) => (
                  <div key={h.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <HabitToggle h={h} allIds={habits.filter((x) => x.kind === "manual").map((x) => x.id)} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium" dir="auto">{h.name}</p>
                      <p className="text-xs text-muted">{h.frequency === "weekly" ? `${h.weekCount} of ${h.target} this week` : h.areaName}</p>
                    </div>
                    <StreakBadge n={h.streak} unit={h.frequency === "daily" ? "day" : "wk"} />
                  </div>
                ))}
              </div>
            ) : (
              <Empty><Link href="/habits" className="font-medium text-ink underline decoration-neutral-300 underline-offset-2">Create habits</Link> to check them here.</Empty>
            )}
          </section>
          <section className="card">
            <SectionHeader title="Focus" className="mb-4" />
            <FocusTimer areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} tasks={openAll.map((t) => ({ id: t.id, title: t.title, areaId: t.areaId }))} />
          </section>
          <section className="card">
            <SectionHeader title="Week balance" className="mb-2" />
            <BalanceBar b={v.balance} compact />
          </section>
        </div>
      </div>
    </>
  );
}
