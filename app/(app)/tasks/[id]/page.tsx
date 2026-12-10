import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Repeat, Trash2 } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getTask, listAreas, listProjects, repeatLabel } from "@/lib/data";
import { ProjectSelect, AreaSelect } from "@/components/ui";
import { ConfirmButton, SubmitButton } from "@/components/client";
import { deleteTaskAction, saveTaskAction } from "@/app/actions";
import { renderMarkdown } from "@/lib/markdown";
import { ASSIGNEES, LABELS, PRIORITIES, TASK_STATUSES, WEEKDAYS } from "@/lib/types";

export default async function TaskPage({ params, searchParams }: { params: { id: string }; searchParams: { back?: string } }) {
  await requireAuth();
  const [task, projects, areas] = await Promise.all([getTask(params.id), listProjects(), listAreas({ includeHidden: true })]);
  if (!task) notFound();
  const back = searchParams.back?.startsWith("/") ? searchParams.back : "/tasks";
  const area = areas.find((a) => a.id === task.areaId);

  return (
    <>
      <Link href={back} className="group mb-4 inline-flex items-center gap-1 text-[13px] font-medium text-muted transition-colors hover:text-ink">
        <ArrowLeft className="h-4 w-4 transition-transform duration-160 group-hover:-translate-x-0.5" /> Back
      </Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <form action={saveTaskAction} className="card space-y-5">
          <input type="hidden" name="id" value={task.id} />
          <input type="hidden" name="redirect" value={back} />
          <input name="title" defaultValue={task.title} required className="input border-0 px-0 text-xl font-semibold tracking-[-0.01em] shadow-none focus:shadow-none" dir="auto" aria-label="Task" />
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Status</label>
              <select name="status" defaultValue={task.status} className="input">
                {TASK_STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Area</label>
              <AreaSelect areas={areas} defaultValue={task.areaId} />
            </div>
            <div>
              <label className="label">Project <span className="normal-case tracking-normal text-neutral-400">(sets the area)</span></label>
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
              <div className="flex gap-2">
                <input type="date" name="due" defaultValue={task.due ?? ""} className="input min-w-0 flex-1" />
                <input type="time" name="remindAt" defaultValue={task.remindAt ?? ""} className="input w-[8.5rem]" aria-label="Reminder time" title="Phone reminder at this time on the due date" />
              </div>
              <p className="mt-1 text-[11px] text-muted">Add a time to get a phone reminder{task.remindAt ? ` (now ${task.remindAt})` : ""}. Clear it to remove.</p>
            </div>
          </div>
          <fieldset className="rounded-xl border border-line p-3">
            <legend className="label flex items-center gap-1 px-1"><Repeat className="h-3 w-3" /> Repeat</legend>
            <div className="flex flex-wrap items-center gap-2">
              <select name="repeatFreq" defaultValue={task.repeat?.freq ?? "none"} className="input w-auto">
                <option value="none">Doesn’t repeat</option>
                <option value="daily">Every day</option>
                <option value="weekly">Every week</option>
                <option value="monthly">Every month</option>
              </select>
              <div className="flex gap-1" title="For weekly: pick the days (none = same day each week)">
                {WEEKDAYS.map((d, i) => (
                  <label key={d} className="cursor-pointer">
                    <input type="checkbox" name="repeatDays" value={i} defaultChecked={task.repeat?.days?.includes(i)} className="peer sr-only" />
                    <span className="flex h-8 w-9 items-center justify-center rounded-lg bg-mist text-[11px] font-semibold text-muted transition-colors duration-160 peer-checked:bg-ink peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-ink">{d}</span>
                  </label>
                ))}
              </div>
            </div>
            <p className="mt-2 text-[11px] text-muted">When you complete it, the next one is created automatically.{task.repeat ? ` Now: ${repeatLabel(task.repeat)}.` : ""}</p>
          </fieldset>
          <div>
            <label className="label" htmlFor="notes">Notes (markdown)</label>
            <textarea id="notes" name="notes" defaultValue={task.notes} rows={8} className="input font-mono" dir="auto" />
          </div>
          <SubmitButton>Save</SubmitButton>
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
            <ConfirmButton message="Delete this task?" className="btn-ghost w-full hover:text-brand"><Trash2 className="h-4 w-4" /> Delete task</ConfirmButton>
          </form>
        </aside>
      </div>
    </>
  );
}
