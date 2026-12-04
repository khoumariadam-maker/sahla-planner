import Link from "next/link";
import { requireAuth } from "@/lib/session";
import { listProjects, listTasks } from "@/lib/data";
import { Empty, Shell, TaskRow } from "@/components/ui";
import { QuickTask } from "@/components/forms";
import { ASSIGNEES, LABELS, TASK_STATUSES } from "@/lib/types";

export default async function TasksPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  await requireAuth();
  const { status, assignee, project, q } = searchParams;
  const [projects, tasks] = await Promise.all([
    listProjects(),
    listTasks({ status: status || undefined, assignee: assignee || undefined, projectId: project || undefined, q: q || undefined }),
  ]);
  const pmap = new Map(projects.map((p) => [p.id, p]));
  const here = `/tasks?${new URLSearchParams(Object.entries(searchParams).filter(([, v]) => v) as [string, string][]).toString()}`;
  const open = tasks.filter((t) => t.status !== "done");
  const done = tasks.filter((t) => t.status === "done");

  return (
    <Shell active="/tasks">
      <h1 className="h1 mb-4">Tasks</h1>
      <div className="card mb-4">
        <QuickTask projects={projects} redirectTo={here} />
      </div>

      <form className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto]" method="get">
        <input name="q" defaultValue={q} placeholder="Search…" className="input" />
        <select name="status" defaultValue={status ?? ""} className="input" aria-label="Status">
          <option value="">Any status</option>
          {TASK_STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
        </select>
        <select name="assignee" defaultValue={assignee ?? ""} className="input" aria-label="Assignee">
          <option value="">Anyone</option>
          {ASSIGNEES.map((a) => <option key={a} value={a}>{LABELS[a]}</option>)}
        </select>
        <select name="project" defaultValue={project ?? ""} className="input" aria-label="Project">
          <option value="">All projects</option>
          <option value="none">No project</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <div className="flex gap-2">
          <button className="btn-ghost">Filter</button>
          <Link href="/tasks" className="btn-ghost">Clear</Link>
        </div>
      </form>

      <section className="card mb-4">
        <h2 className="h2 mb-1">Open ({open.length})</h2>
        {open.length ? open.map((t) => <TaskRow key={t.id} task={t} project={t.projectId ? pmap.get(t.projectId) : null} redirectTo={here} />) : <Empty>No open tasks.</Empty>}
      </section>
      {done.length > 0 && (
        <details className="card">
          <summary className="h2 cursor-pointer">Done ({done.length})</summary>
          <div className="mt-2">{done.map((t) => <TaskRow key={t.id} task={t} project={t.projectId ? pmap.get(t.projectId) : null} redirectTo={here} />)}</div>
        </details>
      )}
    </Shell>
  );
}
