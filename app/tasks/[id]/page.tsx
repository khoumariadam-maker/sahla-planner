import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/session";
import { getTask, listProjects } from "@/lib/data";
import { ProjectSelect, Shell } from "@/components/ui";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { deleteTaskAction, saveTaskAction } from "@/app/actions";
import { renderMarkdown } from "@/lib/markdown";
import { ASSIGNEES, LABELS, PRIORITIES, TASK_STATUSES } from "@/lib/types";

export default async function TaskPage({ params, searchParams }: { params: { id: string }; searchParams: { back?: string } }) {
  await requireAuth();
  const [task, projects] = await Promise.all([getTask(params.id), listProjects()]);
  if (!task) notFound();
  const back = searchParams.back?.startsWith("/") ? searchParams.back : "/tasks";

  return (
    <Shell active="/tasks">
      <Link href={back} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted transition hover:gap-1.5 hover:text-ink">← Back</Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <form action={saveTaskAction} className="card space-y-4 animate-fade-up">
          <input type="hidden" name="id" value={task.id} />
          <input type="hidden" name="redirect" value={back} />
          <div>
            <label className="label" htmlFor="title">Task</label>
            <input id="title" name="title" defaultValue={task.title} required className="input border-0 px-0 text-xl font-black shadow-none focus:ring-0" dir="auto" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Status</label>
              <select name="status" defaultValue={task.status} className="input">
                {TASK_STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Project</label>
              <ProjectSelect projects={projects} defaultValue={task.projectId} />
            </div>
            <div>
              <label className="label">Who</label>
              <select name="assignee" defaultValue={task.assignee} className="input">
                {ASSIGNEES.map((a) => <option key={a} value={a}>{LABELS[a]}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select name="priority" defaultValue={task.priority} className="input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{LABELS[p]}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Due date</label>
              <input type="date" name="due" defaultValue={task.due ?? ""} className="input" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="notes">Notes (markdown)</label>
            <textarea id="notes" name="notes" defaultValue={task.notes} rows={10} className="input font-mono" dir="auto" />
          </div>
          <div className="flex justify-between">
            <SubmitButton>Save</SubmitButton>
          </div>
        </form>

        <aside className="space-y-4">
          {task.notes && (
            <div className="card">
              <p className="label">Preview</p>
              <div className="md" dangerouslySetInnerHTML={{ __html: renderMarkdown(task.notes) }} />
            </div>
          )}
          <div className="card space-y-1 text-xs text-muted">
            <p>Created {task.createdAt.slice(0, 16).replace("T", " ")}</p>
            <p>Updated {task.updatedAt.slice(0, 16).replace("T", " ")}</p>
            {task.doneAt && <p>Done {task.doneAt.slice(0, 16).replace("T", " ")}</p>}
            <p className="pt-1">ID <code>{task.id}</code></p>
          </div>
          <form action={deleteTaskAction}>
            <input type="hidden" name="id" value={task.id} />
            <input type="hidden" name="redirect" value={back} />
            <ConfirmButton message="Delete this task?" className="btn-ghost w-full text-brand">Delete task</ConfirmButton>
          </form>
        </aside>
      </div>
    </Shell>
  );
}
