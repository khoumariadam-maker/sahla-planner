import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getDoc, getProject, listAreas, listProjects } from "@/lib/data";
import { AreaTag } from "@/components/ui";
import { DocEditor } from "@/components/doc-editor";
import { ConfirmButton } from "@/components/client";
import { deleteDocAction } from "@/app/actions";
import { renderMarkdown } from "@/lib/markdown";

export default async function DocPage({ params, searchParams }: { params: { id: string }; searchParams: { edit?: string } }) {
  await requireAuth();
  const doc = await getDoc(params.id);
  if (!doc) notFound();
  const [projects, project, areas] = await Promise.all([listProjects(), doc.projectId ? getProject(doc.projectId) : null, listAreas({ includeHidden: true })]);
  const area = areas.find((a) => a.id === doc.areaId);
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <Link href={project ? `/projects/${project.id}` : "/docs"} className="inline-flex items-center gap-1 text-sm font-medium text-muted transition-all hover:gap-1.5 hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> {project ? project.name : "Plans & notes"}
        </Link>
        <div className="flex gap-2">
          {searchParams.edit ? <Link href={`/docs/${doc.id}`} className="btn-ghost">View</Link> : <Link href={`/docs/${doc.id}?edit=1`} className="btn"><Pencil className="h-4 w-4" /> Edit</Link>}
          <form action={deleteDocAction}>
            <input type="hidden" name="id" value={doc.id} />
            <ConfirmButton message="Delete this document?" className="btn-ghost text-brand"><Trash2 className="h-4 w-4" /></ConfirmButton>
          </form>
        </div>
      </div>
      {searchParams.edit ? (
        <DocEditor doc={doc} projects={projects.map((p) => ({ id: p.id, name: p.name }))} areas={areas.map((a) => ({ id: a.id, name: a.name }))} />
      ) : (
        <article className="card animate-fade-up p-6 sm:p-10" style={{ borderTop: `3px solid ${area?.color ?? "#E8E8E8"}` }}>
          <div className="mb-2"><AreaTag area={area} /></div>
          <h1 className="h1 mb-1" dir="auto">{doc.title}</h1>
          <p className="mb-6 text-xs text-muted">Updated {doc.updatedAt.slice(0, 16).replace("T", " ")} · ID <code>{doc.id}</code></p>
          <div className="md" dangerouslySetInnerHTML={{ __html: renderMarkdown(doc.body) }} />
        </article>
      )}
    </>
  );
}
