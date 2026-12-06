import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { getProject, listProjects } from "@/lib/data";
import { DocEditor } from "@/components/doc-editor";

export default async function NewDocPage({ searchParams }: { searchParams: { project?: string } }) {
  await requireAuth();
  const { id: areaId, areas } = await currentArea();
  const projects = await listProjects();
  const proj = searchParams.project ? await getProject(searchParams.project) : null;
  return (
    <>
      <Link href="/docs" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted transition-all hover:gap-1.5 hover:text-ink"><ArrowLeft className="h-4 w-4" /> Plans & notes</Link>
      <DocEditor projects={projects.map((p) => ({ id: p.id, name: p.name }))} projectId={searchParams.project ?? null}
        areas={areas.map((a) => ({ id: a.id, name: a.name }))} areaId={proj?.areaId ?? areaId} />
    </>
  );
}
