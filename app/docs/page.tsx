import Link from "next/link";
import { requireAuth } from "@/lib/session";
import { listDocs, listProjects } from "@/lib/data";
import { Empty, Shell } from "@/components/ui";

export default async function DocsPage() {
  await requireAuth();
  const [docs, projects] = await Promise.all([listDocs(), listProjects()]);
  const pmap = new Map(projects.map((p) => [p.id, p]));
  return (
    <Shell active="/docs">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="h1">Plans & notes</h1>
        <Link href="/docs/new" className="btn">+ New</Link>
      </div>
      <div className="card">
        {docs.length ? (
          <ul className="divide-y divide-line">
            {docs.map((d) => (
              <li key={d.id}>
                <Link href={`/docs/${d.id}`} className="flex items-center gap-3 py-3 hover:underline">
                  <span className="min-w-0 flex-1 truncate font-semibold" dir="auto">{d.title}</span>
                  {d.projectId && pmap.get(d.projectId) && (
                    <span className="chip bg-mist text-neutral-700">{pmap.get(d.projectId)!.name}</span>
                  )}
                  <span className="shrink-0 text-xs text-muted">{d.updatedAt.slice(0, 10)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Write your strategy, campaign plans and briefs here. Markdown works (# titles, - lists, | tables |).</Empty>
        )}
      </div>
    </Shell>
  );
}
