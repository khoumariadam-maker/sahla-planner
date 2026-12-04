import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/session";
import { getProject, listDocs, listLogs, listProjects, listTasks } from "@/lib/data";
import { Bar, Empty, Shell, TaskRow } from "@/components/ui";
import { QuickTask } from "@/components/forms";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { addLogAction, deleteProjectAction, saveProjectAction } from "@/app/actions";
import { LABELS, PROJECT_STATUSES, TASK_STATUSES } from "@/lib/types";

export default async function ProjectPage({ params, searchParams }: { params: { id: string }; searchParams: { edit?: string } }) {
  await requireAuth();
  const project = await getProject(params.id);
  if (!project) notFound();
  const [tasks, docs, logs, projects] = await Promise.all([
    listTasks({ projectId: project.id }), listDocs(project.id), listLogs({ projectId: project.id, limit: 15 }), listProjects(),
  ]);
  const done = tasks.filter((t) => t.status === "done").length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const here = `/projects/${project.id}`;

  return (
    <Shell active="/projects">
      <Link href="/projects" className="mb-3 inline-block text-sm font-medium text-muted hover:text-ink">← Projects</Link>
      {searchParams.edit ? (
        <form action={saveProjectAction} className="card mb-6 space-y-3">
          <input type="hidden" name="id" value={project.id} />
          <input name="name" defaultValue={project.name} required className="input text-lg font-bold" dir="auto" />
          <textarea name="description" defaultValue={project.description} rows={3} className="input" dir="auto" placeholder="Description" />
          <div className="flex flex-wrap items-center gap-2">
            <select name="status" defaultValue={project.status} className="input w-auto">
              {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
            </select>
            <SubmitButton>Save</SubmitButton>
            <Link href={here} className="btn-ghost">Cancel</Link>
          </div>
        </form>
      ) : (
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="h1" dir="auto">{project.name}</h1>
            {project.description && <p className="mt-1 max-w-2xl text-sm text-muted" dir="auto">{project.description}</p>}
            <div className="mt-3 max-w-md"><Bar percent={percent} /></div>
            <p className="mt-1 text-xs text-muted">{done}/{tasks.length} tasks done · {percent}% · {LABELS[project.status]}</p>
          </div>
          <div className="flex gap-2">
            <Link href={`${here}?edit=1`} className="btn-ghost">Edit</Link>
            <form action={deleteProjectAction}>
              <input type="hidden" name="id" value={project.id} />
              <ConfirmButton message="Delete this project? Its tasks and docs are kept (without project)." className="btn-ghost text-brand">Delete</ConfirmButton>
            </form>
          </div>
        </div>
      )}

      <div className="card mb-6"><QuickTask projects={projects} projectId={project.id} redirectTo={here} /></div>

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {TASK_STATUSES.map((s) => {
          const col = tasks.filter((t) => t.status === s);
          return (
            <section key={s} className="rounded-2xl border border-line bg-mist p-3">
              <h2 className="mb-2 flex items-center justify-between text-sm font-bold">
                {LABELS[s]} <span className="text-muted">{col.length}</span>
              </h2>
              {col.length ? col.map((t) => <TaskRow key={t.id} task={t} redirectTo={here} compact />) : <Empty>—</Empty>}
            </section>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="h2">Plans & notes</h2>
            <Link href={`/docs/new?project=${project.id}`} className="btn-ghost">+ New</Link>
          </div>
          {docs.length ? (
            <ul className="divide-y divide-line">
              {docs.map((d) => (
                <li key={d.id}>
                  <Link href={`/docs/${d.id}`} className="flex justify-between gap-3 py-2 text-sm hover:underline">
                    <span className="truncate font-medium" dir="auto">{d.title}</span>
                    <span className="shrink-0 text-muted">{d.updatedAt.slice(0, 10)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No plans yet.</Empty>
          )}
        </section>
        <section className="card">
          <h2 className="h2 mb-2">Log</h2>
          <form action={addLogAction} className="mb-3 flex gap-2">
            <input type="hidden" name="redirect" value={here} />
            <input type="hidden" name="projectId" value={project.id} />
            <input name="text" required placeholder="What happened?" className="input" dir="auto" />
            <SubmitButton>Log</SubmitButton>
          </form>
          {logs.length ? (
            <ul className="space-y-2 text-sm">
              {logs.map((l) => (
                <li key={l.id} className="flex gap-3">
                  <span className="w-20 shrink-0 text-muted">{l.date.slice(5)}</span>
                  <span className="flex-1" dir="auto">{l.text}</span>
                  <span className="shrink-0 text-xs text-muted">{LABELS[l.author]}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No entries yet.</Empty>
          )}
        </section>
      </div>
    </Shell>
  );
}
