import Link from "next/link";
import { Archive, ArchiveRestore, Pencil, Plus, Repeat, Trash2, Trophy } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { habitsWithStats, listHabits } from "@/lib/data";
import { today } from "@/lib/dates";
import { AreaSelect, AreaTag, Empty, PageHeader, Ring } from "@/components/ui";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { Heatmap, HabitToggle, StreakBadge, WeekDots, type HabitView } from "@/components/habits";
import { IconPicker } from "@/components/forms-client";
import { archiveHabitAction, deleteHabitAction, saveHabitAction } from "@/app/actions";

export default async function HabitsPage({ searchParams }: { searchParams: { edit?: string; new?: string } }) {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const [stats, all] = await Promise.all([habitsWithStats(areaId), listHabits({ area: areaId, includeArchived: true })]);
  const amap = new Map(areas.map((a) => [a.id, a]));
  const views: HabitView[] = stats.map((h) => {
    const a = amap.get(h.habit.areaId);
    return { id: h.habit.id, name: h.habit.name, icon: h.habit.icon, color: a?.color ?? "#0A0A0A", areaName: a?.name ?? "", kind: h.habit.kind,
      frequency: h.habit.frequency, target: h.habit.target, dates: Array.from(h.dates), streak: h.streak, best: h.best, weekCount: h.weekCount, weekTarget: h.weekTarget };
  });
  const archived = all.filter((h) => h.archived);
  const editing = searchParams.edit ? all.find((h) => h.id === searchParams.edit) : null;
  const t = today();
  const dueToday = views.filter((h) => h.frequency === "daily" || h.weekCount < h.weekTarget || h.dates.includes(t));
  const doneToday = dueToday.filter((h) => h.dates.includes(t)).length;
  const pct = dueToday.length ? Math.round((doneToday / dueToday.length) * 100) : 0;
  const manualIds = views.filter((h) => h.kind === "manual").map((h) => h.id);
  const showForm = !!editing || !!searchParams.new || views.length === 0;

  return (
    <>
      <PageHeader title="Habits" sub="Small things, every day. Tap to check." area={area}>
        {!showForm && <Link href="/habits?new=1" className="btn"><Plus className="h-4 w-4" /> New habit</Link>}
      </PageHeader>

      {views.length > 0 && (
        <section className="card mb-6 flex flex-wrap items-center gap-5 animate-fade-up">
          <Ring percent={pct} size={76} stroke={8} color={area?.color ?? "#0A0A0A"} label={<span className="text-sm">{doneToday}/{dueToday.length}</span>} />
          <div className="flex-1">
            <p className="text-lg font-black">{pct === 100 ? "All done today 🎉" : `${dueToday.length - doneToday} left for today`}</p>
            <p className="text-sm text-muted">Best current streak: {Math.max(0, ...views.map((v) => v.streak))} · longest ever: {Math.max(0, ...views.map((v) => v.best))}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {views.map((h) => <HabitToggle key={h.id} h={h} allIds={manualIds} />)}
          </div>
        </section>
      )}

      {showForm && (
        <form action={saveHabitAction} className="card mb-6 space-y-3 animate-scale-in">
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <h2 className="h2"><Repeat className="h-4 w-4" /> {editing ? "Edit habit" : "New habit"}</h2>
          <input name="name" required defaultValue={editing?.name} placeholder="e.g. Gym, Study 2h, Post on Sahla, Read 10 pages, Sleep before 00:00" className="input text-base font-semibold" dir="auto" />
          <div className="grid gap-2 sm:grid-cols-3">
            <select name="frequency" defaultValue={editing?.frequency ?? "daily"} className="input">
              <option value="daily">Every day</option>
              <option value="weekly">X times a week</option>
            </select>
            <input name="target" type="number" min={1} max={7} defaultValue={editing?.frequency === "weekly" ? editing.target : 3} className="input" aria-label="Times per week" title="Times per week (for weekly habits)" />
            <AreaSelect areas={areas} defaultValue={editing?.areaId ?? areaId} />
          </div>
          <IconPicker value={editing?.icon ?? "target"} />
          <div className="flex gap-2">
            <SubmitButton>{editing ? "Save" : "Add habit"}</SubmitButton>
            {(editing || searchParams.new) && <Link href="/habits" className="btn-ghost">Cancel</Link>}
          </div>
        </form>
      )}

      {views.length ? (
        <div className="stagger grid gap-4 lg:grid-cols-2">
          {views.map((h, i) => (
            <section key={h.id} className="card card-hover" style={{ ["--i" as string]: i } as React.CSSProperties}>
              <div className="flex items-start gap-3">
                <HabitToggle h={h} allIds={manualIds} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-bold" dir="auto">{h.name}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {areaId === "all" && <AreaTag area={amap.get(stats[i].habit.areaId)} />}
                    <StreakBadge n={h.streak} unit={h.frequency === "daily" ? "day" : "week"} />
                    {h.best > 0 && <span className="chip bg-mist text-neutral-600"><Trophy className="h-3 w-3" /> best {h.best}</span>}
                    {h.kind !== "manual" && <span className="chip bg-mist text-neutral-600">automatic</span>}
                  </div>
                </div>
                <div className="flex gap-1">
                  {h.kind === "manual" && <Link href={`/habits?edit=${h.id}`} className="rounded-lg p-1.5 text-muted hover:bg-mist hover:text-ink" aria-label="Edit"><Pencil className="h-4 w-4" /></Link>}
                  <form action={archiveHabitAction}>
                    <input type="hidden" name="id" value={h.id} /><input type="hidden" name="archived" value="1" />
                    <button className="rounded-lg p-1.5 text-muted hover:bg-mist hover:text-ink" aria-label="Archive"><Archive className="h-4 w-4" /></button>
                  </form>
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-semibold text-muted">This week</span>
                  <span className="font-bold tabular-nums">{h.weekCount}/{h.weekTarget}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-mist">
                  <div className="h-full origin-left animate-grow-x rounded-full" style={{ width: `${Math.min(100, (h.weekCount / h.weekTarget) * 100)}%`, background: h.color }} />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="label">Last 7 days</p>
                  <WeekDots h={h} />
                </div>
              </div>
              <div className="mt-4">
                <p className="label">20 weeks</p>
                <Heatmap h={h} />
              </div>
            </section>
          ))}
        </div>
      ) : !showForm ? (
        <div className="card"><Empty icon={Repeat}>No habits{area ? ` in ${area.name}` : ""} yet.</Empty></div>
      ) : null}

      {archived.length > 0 && (
        <details className="card mt-6">
          <summary className="h2 cursor-pointer select-none"><Archive className="h-4 w-4" /> Archived <span className="chip bg-mist text-muted">{archived.length}</span></summary>
          <ul className="mt-2 divide-y divide-line">
            {archived.map((h) => (
              <li key={h.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="flex-1" dir="auto">{h.name}</span>
                <form action={archiveHabitAction}>
                  <input type="hidden" name="id" value={h.id} /><input type="hidden" name="archived" value="0" />
                  <button className="btn-ghost py-1"><ArchiveRestore className="h-4 w-4" /> Restore</button>
                </form>
                <form action={deleteHabitAction}>
                  <input type="hidden" name="id" value={h.id} />
                  <ConfirmButton message="Delete this habit and its history?" className="btn-ghost py-1 text-brand"><Trash2 className="h-4 w-4" /></ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
