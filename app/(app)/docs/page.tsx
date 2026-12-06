import Link from "next/link";
import { FileText, Plus } from "lucide-react";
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
        <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {docs.map((d, i) => {
            const preview = d.body.replace(/[#>*`|\-\[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
            const a = amap.get(d.areaId);
            return (
              <Link key={d.id} href={`/docs/${d.id}`} style={{ ["--i" as string]: i, borderTop: `3px solid ${a?.color ?? "#E8E8E8"}` } as React.CSSProperties} className="card card-hover flex flex-col">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mist text-neutral-500"><FileText className="h-4 w-4" /></span>
                  {areaId === "all" && <AreaTag area={a} />}
                  {d.projectId && pmap.get(d.projectId) && <span className="chip bg-mist text-neutral-700" dir="auto">{pmap.get(d.projectId)!.name}</span>}
                </div>
                <h2 className="font-bold leading-snug" dir="auto">{d.title}</h2>
                {preview && <p className="mt-1 line-clamp-3 flex-1 text-sm text-muted" dir="auto">{preview}</p>}
                <p className="mt-3 text-[11px] font-medium text-neutral-400">Updated {fmtDay(d.updatedAt.slice(0, 10))}</p>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="card"><Empty icon={FileText}>Strategy, campaign plans, course notes, training programs… Markdown works: # titles, - lists, - [ ] checklists, | tables |.</Empty></div>
      )}
    </>
  );
}
