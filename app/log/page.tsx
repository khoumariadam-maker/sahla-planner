import { requireAuth } from "@/lib/session";
import { listLogs, listProjects, today } from "@/lib/data";
import { Empty, ProjectSelect, Shell } from "@/components/ui";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { addLogAction, deleteLogAction } from "@/app/actions";
import { LABELS } from "@/lib/types";

export default async function LogPage() {
  await requireAuth();
  const [logs, projects] = await Promise.all([listLogs({ limit: 300 }), listProjects()]);
  const pmap = new Map(projects.map((p) => [p.id, p]));
  const days = Array.from(new Set(logs.map((l) => l.date)));

  return (
    <Shell active="/log">
      <h1 className="h1 mb-4">Daily log</h1>
      <form action={addLogAction} className="card mb-6 grid gap-2 sm:grid-cols-[auto_1fr_auto_auto]">
        <input type="hidden" name="redirect" value="/log" />
        <input type="date" name="date" defaultValue={today()} className="input" aria-label="Date" />
        <input name="text" required placeholder="What happened? What did you do? What did you learn?" className="input" dir="auto" />
        <ProjectSelect projects={projects} />
        <SubmitButton>Add</SubmitButton>
      </form>
      {days.length ? (
        <div className="space-y-4">
          {days.map((d) => (
            <section key={d} className="card">
              <h2 className="h2 mb-2">{new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</h2>
              <ul className="divide-y divide-line">
                {logs.filter((l) => l.date === d).map((l) => (
                  <li key={l.id} className="flex items-start gap-3 py-2 text-sm">
                    <span className="flex-1 whitespace-pre-wrap" dir="auto">{l.text}</span>
                    {l.projectId && pmap.get(l.projectId) && <span className="chip bg-mist text-neutral-700">{pmap.get(l.projectId)!.name}</span>}
                    <span className="chip bg-paper text-neutral-600 ring-1 ring-line">{LABELS[l.author]}</span>
                    <form action={deleteLogAction}>
                      <input type="hidden" name="id" value={l.id} />
                      <ConfirmButton message="Delete this entry?" className="text-xs text-muted hover:text-brand">✕</ConfirmButton>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <Empty>No entries yet. Write one line a day: it becomes your history.</Empty>
      )}
    </Shell>
  );
}
