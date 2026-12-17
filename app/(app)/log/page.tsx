import { X } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { listLogs, listProjects } from "@/lib/data";
import { fmtDay, today } from "@/lib/dates";
import { AreaSelect, Empty, PageHeader, ProjectSelect } from "@/components/ui";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { addLogAction, deleteLogAction } from "@/app/actions";
import { LABELS } from "@/lib/types";

export default async function LogPage() {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const [logs, projects] = await Promise.all([listLogs({ limit: 300, area: areaId }), listProjects(areaId)]);
  const pmap = new Map(projects.map((p) => [p.id, p]));
  const amap = new Map(areas.map((a) => [a.id, a]));
  const days = Array.from(new Set(logs.map((l) => l.date)));

  return (
    <>
      <PageHeader title="Daily log" area={area} />
      <form action={addLogAction} className="card mb-6 flex flex-wrap items-center gap-2">
        <input type="hidden" name="redirect" value="/log" />
        <input name="text" required placeholder="What happened today?" className="input min-w-0 flex-1" dir="auto" />
        <SubmitButton>Add</SubmitButton>
        <details className="w-full">
          <summary className="cursor-pointer text-xs font-medium text-muted">Details</summary>
          <div className="grid gap-2 pt-2 sm:grid-cols-3">
        <input type="date" name="date" defaultValue={today()} className="input" aria-label="Date" />
        <AreaSelect areas={areas} defaultValue={areaId} />
        <ProjectSelect projects={projects} />
          </div>
        </details>
      </form>
      {days.length ? (
        <div className="relative space-y-8 border-s border-line ps-6">
          {days.map((d) => (
            <section key={d} className="relative">
              <span className={`absolute -start-[29px] top-[5px] h-[9px] w-[9px] rounded-full ring-4 ring-[#fafafa] ${d === today() ? "bg-ink" : "bg-neutral-300"}`} />
              <h2 className="mb-2 text-sm font-semibold">{d === today() ? "Today" : fmtDay(d, { weekday: "long", day: "numeric", month: "long" })}</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper">
                {logs.filter((l) => l.date === d).map((l) => (
                  <li key={l.id} className="group flex flex-wrap items-start gap-x-3 gap-y-1 px-4 py-3 hover:bg-[#FCFCFC]">
                    <span className="min-w-0 flex-1 basis-56 whitespace-pre-wrap break-words text-sm leading-relaxed" dir="auto">{l.text}</span>
                    <span className="ms-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-muted">
                    {areaId === "all" && <span>{amap.get(l.areaId)?.name}</span>}
                    {l.projectId && pmap.get(l.projectId) && <span dir="auto">{pmap.get(l.projectId)!.name}</span>}
                    <span className={l.author === "owner" ? "" : "font-medium text-neutral-700"}>{LABELS[l.author]}</span>
                    <form action={deleteLogAction} className="shrink-0">
                      <input type="hidden" name="id" value={l.id} />
                      <ConfirmButton message="Delete this entry?" className="icon-btn"><X className="h-4 w-4" /><span className="sr-only">Delete entry</span></ConfirmButton>
                    </form>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="card"><Empty>No entries yet</Empty></div>
      )}
    </>
  );
}
