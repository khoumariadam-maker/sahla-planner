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
      <PageHeader title="Daily log" sub="What happened, what you did, what you learned" area={area} />
      <form action={addLogAction} className="card mb-8 grid gap-2 p-3 sm:grid-cols-[auto_1fr_auto_auto_auto]">
        <input type="hidden" name="redirect" value="/log" />
        <input type="date" name="date" defaultValue={today()} className="input" aria-label="Date" />
        <input name="text" required placeholder="Write one line…" className="input" dir="auto" />
        <AreaSelect areas={areas} defaultValue={areaId} />
        <ProjectSelect projects={projects} />
        <SubmitButton>Add</SubmitButton>
      </form>
      {days.length ? (
        <div className="relative space-y-8 border-s border-line ps-6">
          {days.map((d) => (
            <section key={d} className="relative">
              <span className={`absolute -start-[29px] top-[5px] h-[9px] w-[9px] rounded-full ring-4 ring-[#fafafa] ${d === today() ? "bg-brand" : "bg-ink"}`} />
              <h2 className="mb-2.5 text-sm font-semibold">{d === today() ? "Today" : fmtDay(d, { weekday: "long", day: "numeric", month: "long" })}</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper">
                {logs.filter((l) => l.date === d).map((l) => (
                  <li key={l.id} className="group flex flex-wrap items-start gap-x-3 gap-y-1.5 px-4 py-3 transition-colors duration-160 hover:bg-[#FCFCFC]">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: amap.get(l.areaId)?.color ?? "#D4D4D4" }} />
                    <span className="min-w-0 flex-1 basis-56 whitespace-pre-wrap break-words text-sm leading-relaxed" dir="auto">{l.text}</span>
                    <span className="ms-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-muted">
                    {areaId === "all" && <span>{amap.get(l.areaId)?.name}</span>}
                    {l.projectId && pmap.get(l.projectId) && <span dir="auto">{pmap.get(l.projectId)!.name}</span>}
                    <span className={l.author === "owner" ? "" : "font-medium text-neutral-700"}>{LABELS[l.author]}</span>
                    <form action={deleteLogAction} className="opacity-0 transition-opacity duration-160 focus-within:opacity-100 group-hover:opacity-100">
                      <input type="hidden" name="id" value={l.id} />
                      <ConfirmButton message="Delete this entry?" className="rounded-md p-0.5 text-muted hover:bg-mist hover:text-brand"><X className="h-3.5 w-3.5" /></ConfirmButton>
                    </form>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="card"><Empty>No entries yet. One line a day becomes your history (focus sessions add entries too).</Empty></div>
      )}
    </>
  );
}
