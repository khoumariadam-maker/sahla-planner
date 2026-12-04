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
      <Link href="/docs" className="mb-3 inline-block text-sm font-medium text-muted hover:text-ink">← Plans & notes</Link>
      <DocEditor projects={projects} projectId={searchParams.project ?? null} />
    </Shell>
  );
}
