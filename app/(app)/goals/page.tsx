import Link from "next/link";
import { CheckCircle2, ChevronRight, Pencil, Plus, RotateCcw, Trash2, XCircle } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { goalsWithProgress, listProjects, metricNames } from "@/lib/data";
import { fmtDay, quarterOf } from "@/lib/dates";
import { AreaTag, Empty, PageHeader } from "@/components/ui";
import { ConfirmButton } from "@/components/client";
import { AnimatedNumber, GoalStepper, PaceBar, SpringRing } from "@/components/goals";
import { GoalForm } from "@/components/forms-client";
import { deleteGoalAction, setGoalStatusAction } from "@/app/actions";
import { LABELS } from "@/lib/types";

export default async function GoalsPage({ searchParams }: { searchParams: { edit?: string; new?: string } }) {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const [goals, projects, names] = await Promise.all([goalsWithProgress(areaId), listProjects(), metricNames()]);
  const amap = new Map(areas.map((a) => [a.id, a]));
  const rank = new Map(areas.map((a, i) => [a.id, i]));
  const q = quarterOf();
  const editing = searchParams.edit ? goals.find((g) => g.goal.id === searchParams.edit)?.goal : undefined;
  const showForm = !!editing || !!searchParams.new || goals.length === 0;
  // Sahla first, then the other areas in their order
  const active = goals.filter((g) => g.goal.status === "active").sort((a, b) => (rank.get(a.goal.areaId) ?? 99) - (rank.get(b.goal.areaId) ?? 99));
  const closed = goals.filter((g) => g.goal.status !== "active");

  return (
    <>
      <PageHeader title="Goals" sub={`${q.label} · ${active.length} active · ${active.filter((g) => g.onTrack).length} on track`} area={area}>
        {!showForm && <Link href="/goals?new=1" className="btn"><Plus className="h-4 w-4" /> New goal</Link>}
      </PageHeader>

      {showForm && (
        <section className="card mb-6">
          <h2 className="h2 mb-4">{editing ? "Edit goal" : "New goal"}</h2>
          <GoalForm goal={editing} areas={areas.map((a) => ({ id: a.id, name: a.name }))} areaId={areaId}
            projects={projects.map((p) => ({ id: p.id, name: p.name, areaId: p.areaId }))} metricNames={names} quarter={q} redirect="/goals" />
          {(editing || searchParams.new) && <Link href="/goals" className="mt-3 inline-block text-xs font-medium text-muted hover:text-ink">Cancel</Link>}
        </section>
      )}

      {active.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {active.map((g) => {
            const a = amap.get(g.goal.areaId);
            const color = a?.color ?? "#0A0A0A";
            const reached = g.percent >= 100;
            return (
              <article key={g.goal.id} className="card flex flex-col">
                <div className="flex items-start gap-4">
                  <SpringRing percent={g.percent} color={color} size={76} stroke={6}>
                    <span className="text-sm font-semibold tracking-[-0.02em]"><AnimatedNumber value={g.percent} suffix="%" /></span>
                  </SpringRing>
                  <div className="min-w-0 flex-1 pt-1">
                    {areaId === "all" && <div className="mb-1"><AreaTag area={a} /></div>}
                    <h3 className="text-sm font-semibold leading-snug tracking-[-0.01em]" dir="auto">{g.goal.title}</h3>
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      <span className={`inline-flex items-center gap-1 font-medium ${reached ? "text-ink" : "text-muted"}`}>
                        {reached ? "Reached" : g.onTrack ? "On track" : "Behind pace"}
                      </span>
                      <span className="text-neutral-300">·</span>
                      <span>{g.daysLeft}d left</span>
                      <span className="text-neutral-300">·</span>
                      <span>{LABELS[g.goal.kind]}{g.goal.kind === "metric" ? `: ${g.goal.metricName}` : ""}</span>
                    </p>
                  </div>
                </div>
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-medium text-muted">Progress details</summary>
                  {g.goal.why && <p className="my-3 text-sm text-muted" dir="auto">{g.goal.why}</p>}
                  <PaceBar percent={g.percent} timePercent={g.timePercent} color={color} />
                  <div className="mt-2 flex justify-between text-xs tabular-nums text-neutral-400">
                    <span>{fmtDay(g.goal.startDate, { day: "numeric", month: "short" })}</span>
                    <span>today {g.timePercent}%</span>
                    <span>{fmtDay(g.goal.endDate, { day: "numeric", month: "short" })}</span>
                  </div>
                </details>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                  {g.goal.kind === "manual" ? (
                    <GoalStepper id={g.goal.id} value={g.value} target={g.target} unit={g.goal.unit} step={g.target >= 50 ? 5 : 1} />
                  ) : (
                    <span className="text-sm font-semibold tabular-nums">{g.value} <span className="font-normal text-muted">/ {g.target}{g.goal.kind === "tasks" ? " tasks" : g.goal.unit ? ` ${g.goal.unit}` : ""}</span></span>
                  )}
                  <details className="relative">
                    <summary className="icon-btn cursor-pointer" aria-label="Goal actions">•••</summary>
                    <div className="absolute bottom-full right-0 z-10 grid w-44 rounded-xl border border-line bg-paper p-1 shadow-soft">
                    <Link href={`/goals?edit=${g.goal.id}`} className="icon-btn" aria-label="Edit" title="Edit"><Pencil className="h-4 w-4" /> Edit</Link>
                    <form action={setGoalStatusAction}><input type="hidden" name="id" value={g.goal.id} /><input type="hidden" name="status" value="achieved" />
                      <button className="btn-ghost w-full" aria-label="Mark achieved" title="Mark achieved"><CheckCircle2 className="h-4 w-4" /> Mark achieved</button></form>
                    <form action={setGoalStatusAction}><input type="hidden" name="id" value={g.goal.id} /><input type="hidden" name="status" value="dropped" />
                      <button className="btn-ghost w-full" aria-label="Drop" title="Drop this goal"><XCircle className="h-4 w-4" /> Drop</button></form>
                    </div>
                  </details>
                </div>
              </article>
            );
          })}
        </div>
      ) : !showForm ? (
        <div className="card"><Empty>No goals yet</Empty></div>
      ) : null}

      {closed.length > 0 && (
        <details className="card group/d mt-6">
          <summary className="h2 cursor-pointer select-none rounded-md">
            <ChevronRight className="h-4 w-4 text-neutral-400 group-open/d:rotate-90" />
            Achieved & dropped <span className="count">{closed.length}</span>
          </summary>
          <ul className="mt-2 divide-y divide-line">
            {closed.map((g) => (
              <li key={g.goal.id} className="flex items-center gap-3 py-2 text-sm">
                <span className={`text-xs font-semibold ${g.goal.status === "achieved" ? "text-ink" : "text-neutral-400"}`}>{LABELS[g.goal.status]}</span>
                <span className="flex-1" dir="auto">{g.goal.title}</span>
                <span className="text-xs tabular-nums text-muted">{g.percent}% · {amap.get(g.goal.areaId)?.name}</span>
                <form action={setGoalStatusAction}><input type="hidden" name="id" value={g.goal.id} /><input type="hidden" name="status" value="active" />
                  <button className="icon-btn" aria-label="Reactivate" title="Reactivate"><RotateCcw className="h-4 w-4" /></button></form>
                <form action={deleteGoalAction}><input type="hidden" name="id" value={g.goal.id} />
                  <ConfirmButton message="Delete this goal?" className="icon-btn hover:text-ink"><Trash2 className="h-4 w-4" /></ConfirmButton></form>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
