import Link from "next/link";
import { CheckCircle2, Goal as GoalIcon, Pencil, Plus, RotateCcw, Trash2, XCircle } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { goalsWithProgress, listProjects, metricNames } from "@/lib/data";
import { fmtDay, quarterOf } from "@/lib/dates";
import { AREA_ICONS } from "@/lib/area-style";
import { Empty, PageHeader } from "@/components/ui";
import { ConfirmButton } from "@/components/client";
import { AnimatedNumber, CelebrateOnce, GoalStepper, PaceBar, SpringRing } from "@/components/goals";
import { GoalForm } from "@/components/forms-client";
import { deleteGoalAction, setGoalStatusAction } from "@/app/actions";
import { LABELS } from "@/lib/types";

export default async function GoalsPage({ searchParams }: { searchParams: { edit?: string; new?: string } }) {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const [goals, projects, names] = await Promise.all([goalsWithProgress(areaId), listProjects(), metricNames()]);
  const amap = new Map(areas.map((a) => [a.id, a]));
  const q = quarterOf();
  const editing = searchParams.edit ? goals.find((g) => g.goal.id === searchParams.edit)?.goal : undefined;
  const showForm = !!editing || !!searchParams.new || goals.length === 0;
  const active = goals.filter((g) => g.goal.status === "active");
  const closed = goals.filter((g) => g.goal.status !== "active");
  const groups = areas.map((a) => ({ area: a, items: active.filter((g) => g.goal.areaId === a.id) })).filter((g) => g.items.length);

  return (
    <>
      <PageHeader title="Goals" sub={`${q.label} · ${active.length} active · ${active.filter((g) => g.onTrack).length} on track`} area={area}>
        {!showForm && <Link href="/goals?new=1" className="btn"><Plus className="h-4 w-4" /> New goal</Link>}
      </PageHeader>

      {showForm && (
        <section className="card mb-6 animate-scale-in">
          <h2 className="h2 mb-3"><GoalIcon className="h-4 w-4" /> {editing ? "Edit goal" : "New goal"}</h2>
          <GoalForm goal={editing} areas={areas.map((a) => ({ id: a.id, name: a.name }))} areaId={areaId}
            projects={projects.map((p) => ({ id: p.id, name: p.name, areaId: p.areaId }))} metricNames={names} quarter={q} redirect="/goals" />
          {(editing || searchParams.new) && <Link href="/goals" className="mt-2 inline-block text-xs font-semibold text-muted hover:text-ink">Cancel</Link>}
        </section>
      )}

      {groups.length ? (
        <div className="space-y-8">
          {groups.map((grp) => {
            const Icon = AREA_ICONS[grp.area.icon];
            return (
              <section key={grp.area.id}>
                {areaId === "all" && (
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg text-white" style={{ background: grp.area.color }}>{Icon && <Icon className="h-3.5 w-3.5" />}</span>
                    {grp.area.name}
                  </h2>
                )}
                <div className="stagger grid gap-4 lg:grid-cols-2">
                  {grp.items.map((g, i) => (
                    <article key={g.goal.id} className="card card-hover" style={{ ["--i" as string]: i } as React.CSSProperties}>
                      <CelebrateOnce id={g.goal.id} when={g.percent >= 100} />
                      <div className="flex items-start gap-4">
                        <SpringRing percent={g.percent} color={grp.area.color} size={88}>
                          <span className="text-lg font-black"><AnimatedNumber value={g.percent} suffix="%" /></span>
                        </SpringRing>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-black leading-snug" dir="auto">{g.goal.title}</h3>
                          {g.goal.why && <p className="mt-0.5 line-clamp-2 text-xs text-muted" dir="auto">{g.goal.why}</p>}
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <span className={`chip ${g.percent >= 100 ? "bg-ink text-white" : g.onTrack ? "bg-mist text-neutral-700" : "bg-brand/10 text-brand"}`}>
                              {g.percent >= 100 ? "Reached 🎉" : g.onTrack ? "On track" : "Behind pace"}
                            </span>
                            <span className="chip bg-mist text-neutral-600">{g.daysLeft}d left</span>
                            <span className="chip bg-mist text-neutral-600">{LABELS[g.goal.kind]}{g.goal.kind === "metric" ? `: ${g.goal.metricName}` : ""}</span>
                          </div>
                        </div>
                      </div>
                      <div className="mt-4">
                        <PaceBar percent={g.percent} timePercent={g.timePercent} color={grp.area.color} />
                        <div className="mt-1.5 flex justify-between text-[11px] text-muted">
                          <span>{fmtDay(g.goal.startDate, { day: "numeric", month: "short" })}</span>
                          <span>│ = where you should be today ({g.timePercent}%)</span>
                          <span>{fmtDay(g.goal.endDate, { day: "numeric", month: "short" })}</span>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                        {g.goal.kind === "manual" ? (
                          <GoalStepper id={g.goal.id} value={g.value} target={g.target} unit={g.goal.unit} step={g.target >= 50 ? 5 : 1} />
                        ) : (
                          <span className="text-sm font-bold">{g.value} <span className="font-medium text-muted">/ {g.target}{g.goal.kind === "tasks" ? " tasks" : g.goal.unit ? ` ${g.goal.unit}` : ""}</span></span>
                        )}
                        <div className="flex gap-1">
                          <Link href={`/goals?edit=${g.goal.id}`} className="rounded-lg p-1.5 text-muted hover:bg-mist hover:text-ink" aria-label="Edit"><Pencil className="h-4 w-4" /></Link>
                          <form action={setGoalStatusAction}><input type="hidden" name="id" value={g.goal.id} /><input type="hidden" name="status" value="achieved" />
                            <button className="rounded-lg p-1.5 text-muted hover:bg-mist hover:text-ink" aria-label="Mark achieved" title="Mark achieved"><CheckCircle2 className="h-4 w-4" /></button></form>
                          <form action={setGoalStatusAction}><input type="hidden" name="id" value={g.goal.id} /><input type="hidden" name="status" value="dropped" />
                            <button className="rounded-lg p-1.5 text-muted hover:bg-mist hover:text-brand" aria-label="Drop" title="Drop this goal"><XCircle className="h-4 w-4" /></button></form>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : !showForm ? (
        <div className="card"><Empty icon={GoalIcon}>No active goals{area ? ` in ${area.name}` : ""}.</Empty></div>
      ) : null}

      {closed.length > 0 && (
        <details className="card mt-6">
          <summary className="h2 cursor-pointer select-none">Achieved & dropped <span className="chip bg-mist text-muted">{closed.length}</span></summary>
          <ul className="mt-2 divide-y divide-line">
            {closed.map((g) => (
              <li key={g.goal.id} className="flex items-center gap-3 py-2 text-sm">
                <span className={`chip ${g.goal.status === "achieved" ? "bg-ink text-white" : "bg-mist text-muted"}`}>{LABELS[g.goal.status]}</span>
                <span className="flex-1" dir="auto">{g.goal.title}</span>
                <span className="text-xs text-muted">{g.percent}% · {amap.get(g.goal.areaId)?.name}</span>
                <form action={setGoalStatusAction}><input type="hidden" name="id" value={g.goal.id} /><input type="hidden" name="status" value="active" />
                  <button className="rounded-lg p-1.5 text-muted hover:bg-mist hover:text-ink" aria-label="Reactivate"><RotateCcw className="h-4 w-4" /></button></form>
                <form action={deleteGoalAction}><input type="hidden" name="id" value={g.goal.id} />
                  <ConfirmButton message="Delete this goal?" className="rounded-lg p-1.5 text-muted hover:text-brand"><Trash2 className="h-4 w-4" /></ConfirmButton></form>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
