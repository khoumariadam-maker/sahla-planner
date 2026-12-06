import Link from "next/link";
import { requireAuth } from "@/lib/session";
import { listProjects } from "@/lib/data";
import { Shell } from "@/components/ui";
import { DocEditor } from "@/components/doc-editor";

export default async function NewDocPage({ searchParams }: { searchParams: { project?: string } }) {
  await requireAuth();
  const projects = await listProjects();
  return (
    <Shell active="/docs">
      <Link href="/docs" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted transition hover:gap-1.5 hover:text-ink">← Plans & notes</Link>
      <DocEditor projects={projects.map((p) => ({ id: p.id, name: p.name }))} projectId={searchParams.project ?? null} />
    </Shell>
  );
}
