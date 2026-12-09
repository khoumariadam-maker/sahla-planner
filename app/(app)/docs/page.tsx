import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { listDocs, listProjects } from "@/lib/data";
import { fmtDay } from "@/lib/dates";
import { AreaTag, Empty, PageHeader } from "@/components/ui";

export default async function DocsPage() {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const [docs, projects] = await Promise.all([listDocs({ area: areaId }), listProjects()]);
  const pmap = new Map(projects.map((p) => [p.id, p]));
  const amap = new Map(areas.map((a) => [a.id, a]));
  return (
    <>
      <PageHeader title="Plans & notes" sub={`${docs.length} document${docs.length === 1 ? "" : "s"}`} area={area}>
        <Link href="/docs/new" className="btn"><Plus className="h-4 w-4" /> New</Link>
      </PageHeader>
      {docs.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {docs.map((d) => {
            const preview = d.body.replace(/[#>*`|\-\[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
            const a = amap.get(d.areaId);
            return (
              <Link key={d.id} href={`/docs/${d.id}`} className="card card-link flex flex-col">
                {(areaId === "all" || (d.projectId && pmap.get(d.projectId))) && (
                  <div className="mb-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    {areaId === "all" ? <AreaTag area={a} /> : null}
                    {d.projectId && pmap.get(d.projectId) && <span dir="auto">{pmap.get(d.projectId)!.name}</span>}
                  </div>
                )}
                <h2 className="text-[15px] font-semibold leading-snug tracking-[-0.01em]" dir="auto">{d.title}</h2>
                {preview && <p className="mt-1.5 line-clamp-3 flex-1 text-sm leading-relaxed text-muted" dir="auto">{preview}</p>}
                <p className="mt-4 text-[11px] text-neutral-400">Updated {fmtDay(d.updatedAt.slice(0, 10))}</p>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="card"><Empty>Strategy, campaign plans, course notes, training programs… Markdown works: # titles, - lists, - [ ] checklists, | tables |.</Empty></div>
      )}
    </>
  );
}
