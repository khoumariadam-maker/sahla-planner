import { saveTaskAction } from "@/app/actions";
import { SubmitButton } from "./client";
import { ProjectSelect } from "./ui";
import { ASSIGNEES, LABELS, PRIORITIES, type Project } from "@/lib/types";

/** One-line "add a task" form. */
export function QuickTask({ projects, projectId, redirectTo }: { projects: Project[]; projectId?: string; redirectTo: string }) {
  return (
    <form action={saveTaskAction} className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto_auto]">
      <input type="hidden" name="redirect" value={redirectTo} />
      <input name="title" required placeholder="Add a task…" className="input" dir="auto" />
      {projectId ? (
        <input type="hidden" name="projectId" value={projectId} />
      ) : (
        <ProjectSelect projects={projects} />
      )}
      <select name="assignee" defaultValue="owner" className="input" aria-label="Assignee">
        {ASSIGNEES.map((a) => <option key={a} value={a}>{LABELS[a]}</option>)}
      </select>
      <select name="priority" defaultValue="medium" className="input" aria-label="Priority">
        {PRIORITIES.map((p) => <option key={p} value={p}>{LABELS[p]}</option>)}
      </select>
      <input type="date" name="due" className="input" aria-label="Due date" />
      <SubmitButton>Add</SubmitButton>
    </form>
  );
}
