import { saveDocAction } from "@/app/actions";
import { SubmitButton } from "./client";
import { ProjectSelect } from "./ui";
import type { Doc, Project } from "@/lib/types";

export function DocEditor({ doc, projects, projectId }: { doc?: Doc; projects: Project[]; projectId?: string | null }) {
  return (
    <form action={saveDocAction} className="card space-y-3">
      {doc && <input type="hidden" name="id" value={doc.id} />}
      <input name="title" defaultValue={doc?.title} required placeholder="Title" className="input text-lg font-bold" dir="auto" />
      <ProjectSelect projects={projects} defaultValue={doc?.projectId ?? projectId ?? null} />
      <textarea
        name="body"
        defaultValue={doc?.body}
        rows={24}
        placeholder={"# Plan\n\n- [ ] first step\n- [ ] second step\n\n| Day | What |\n|---|---|\n| 1 | … |"}
        className="input font-mono text-[13px] leading-relaxed"
        dir="auto"
      />
      <SubmitButton>Save</SubmitButton>
    </form>
  );
}
