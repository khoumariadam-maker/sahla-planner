import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, NotebookPen, Pencil, Plus, Trash2 } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getProject, listAreas, listDocs, listLogs, listProjects, listTasks } from "@/lib/data";
import { fmtDay } from "@/lib/dates";
import { AreaSelect, AreaTag, Empty, Ring } from "@/components/ui";
import { Board } from "@/components/board";
import { QuickAdd } from "@/components/quick-add";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { addLogAction, deleteProjectAction, saveProjectAction } from "@/app/actions";
import { LABELS, PROJECT_STATUSES } from "@/lib/types";

export default async function ProjectPage({ params, searchParams }: { params: { id: string }; searchParams: { edit?: string } }) {
  await requireAuth();
  const project = await getProject(params.id);
  if (!project) notFound();
  const [tasks, docs, logs, projects, areas] = await Promise.all([
    listTasks({ projectId: project.id }), listDocs({ projectId: project.id }), listLogs({ projectId: project.id, limit: 15 }), listProjects(), listAreas({ includeHidden: true }),
  ]);
  const area = areas.find((a) => a.id === project.areaId);
  const done = tasks.filter((t) => t.status === "done").length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const here = `/projects/${project.id}`;

  return (
    <>
      <Link href="/projects" className="group mb-4 inline-flex items-center gap-1 text-[13px] font-medium text-muted transition-colors hover:text-ink">
        <ArrowLeft className="h-4 w-4 transition-transform duration-160 group-hover:-translate-x-0.5" /> Projects
      </Link>
      {searchParams.edit ? (
        <form action={saveProjectAction} className="card mb-6 space-y-3 animate-scale-in">
          <input type="hidden" name="id" value={project.id} />
          <input type="hidden" name="redirect" value={here} />
          <input name="name" defaultValue={project.name} required className="input text-lg font-semibold" dir="auto" />
          <textarea name="description" defaultValue={project.description} rows={3} className="input" dir="auto" placeholder="Description" />
          <div className="flex flex-wrap items-center gap-2">
            <select name="status" defaultValue={project.status} className="input w-auto">
              {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
            </select>
            <AreaSelect areas={areas} defaultValue={project.areaId} className="input w-auto" />
            <SubmitButton>Save</SubmitButton>
            <Link href={here} className="btn-ghost">Cancel</Link>
          </div>
          <p className="text-[11px] text-muted">Moving the project to another area moves its tasks and notes too.</p>
        </form>
      ) : (
        <div className="mb-6 flex flex-wrap items-center gap-5">
          <Ring percent={percent} size={84} stroke={8} color={area?.color} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="h1 truncate" dir="auto">{project.name}</h1>
              <AreaTag area={area} />
              {project.status !== "active" && <span className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold text-muted">{LABELS[project.status]}</span>}
            </div>
            {project.description && <p className="mt-1 max-w-2xl text-sm text-muted" dir="auto">{project.description}</p>}
            <p className="mt-1 text-xs tabular-nums text-muted">{done} of {tasks.length} tasks done</p>
          </div>
          <div className="flex gap-2">
            <Link href={`${here}?edit=1`} className="btn-ghost"><Pencil className="h-4 w-4" /> Edit</Link>
            <form action={deleteProjectAction}>
              <input type="hidden" name="id" value={project.id} />
              <ConfirmButton message="Delete this project? Its tasks and docs are kept (without project)." className="btn-ghost hover:text-brand"><Trash2 className="h-4 w-4" /></ConfirmButton>
            </form>
          </div>
        </div>
      )}

      <div className="mb-5">
        <QuickAdd projects={projects.map((p) => ({ id: p.id, name: p.name }))} areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} areaId={project.areaId} projectId={project.id} />
      </div>
      <div className="mb-6"><Board tasks={tasks} back={here} color={area?.color} /></div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="h2">Plans & notes</h2>
            <Link href={`/docs/new?project=${project.id}`} className="btn-ghost py-1.5"><Plus className="h-4 w-4" /> New</Link>
          </div>
          {docs.length ? (
            <ul className="divide-y divide-line">
              {docs.map((d) => (
                <li key={d.id}>
                  <Link href={`/docs/${d.id}`} className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-sm transition-colors hover:bg-mist/70">
                    <span className="truncate font-medium" dir="auto">{d.title}</span>
                    <span className="shrink-0 text-xs text-muted">{fmtDay(d.updatedAt.slice(0, 10))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty icon={FileText}>No plans yet.</Empty>}
        </section>
        <section className="card">
          <h2 className="h2 mb-3">Log</h2>
          <form action={addLogAction} className="mb-3 flex gap-2">
            <input type="hidden" name="redirect" value={here} />
            <input type="hidden" name="projectId" value={project.id} />
            <input name="text" required placeholder="What happened?" className="input" dir="auto" />
            <SubmitButton>Log</SubmitButton>
          </form>
          {logs.length ? (
            <ol className="relative space-y-3 border-s border-line ps-4">
              {logs.map((l) => (
                <li key={l.id} className="relative text-sm">
                  <span className="absolute -start-[20.5px] top-[7px] h-[7px] w-[7px] rounded-full ring-[3px] ring-paper" style={{ background: l.author === "owner" ? area?.color ?? "#0A0A0A" : "#E10600" }} />
                  <p dir="auto">{l.text}</p>
                  <p className="mt-0.5 text-xs text-muted">{fmtDay(l.date)} · {LABELS[l.author]}</p>
                </li>
              ))}
            </ol>
          ) : <Empty icon={NotebookPen}>No entries yet.</Empty>}
        </section>
      </div>
    </>
  );
}
