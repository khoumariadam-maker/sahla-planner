import Link from "next/link";
import { FolderKanban, Plus } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { listTasks, overview } from "@/lib/data";
import { AREA_ICONS } from "@/lib/area-style";
import { AreaSelect, Empty, PageHeader, Ring } from "@/components/ui";
import { SubmitButton } from "@/components/client";
import { saveProjectAction } from "@/app/actions";
import { LABELS } from "@/lib/types";

export default async function ProjectsPage() {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const [{ perProject }, tasks] = await Promise.all([overview(areaId), listTasks({ area: areaId })]);
  const groups = areas.map((a) => ({ area: a, items: perProject.filter((p) => p.project.areaId === a.id) })).filter((g) => g.items.length);
  let i = 0;
  return (
    <>
      <PageHeader title="Projects" sub={`${perProject.filter((p) => p.project.status === "active").length} active`} area={area} />
      <form action={saveProjectAction} className="card mb-6 grid gap-2 sm:grid-cols-[1fr_2fr_auto_auto]">
        <input name="name" required placeholder="New project name" className="input" dir="auto" />
        <input name="description" placeholder="What is it about? (optional)" className="input" dir="auto" />
        <AreaSelect areas={areas} defaultValue={areaId} className="input sm:w-40" />
        <SubmitButton><Plus className="h-4 w-4" /> Create</SubmitButton>
      </form>
      {groups.length ? (
        <div className="space-y-8">
          {groups.map((g) => {
            const Icon = AREA_ICONS[g.area.icon];
            return (
              <section key={g.area.id}>
                {areaId === "all" && (
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg text-white" style={{ background: g.area.color }}>{Icon && <Icon className="h-3.5 w-3.5" />}</span>
                    {g.area.name} <span className="text-muted">{g.items.length}</span>
                  </h2>
                )}
                <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map(({ project: p, total, done, open, percent }) => {
                    const pt = tasks.filter((t) => t.projectId === p.id);
                    const seg = (s: string) => (total ? (pt.filter((t) => t.status === s).length / total) * 100 : 0);
                    const k = i++;
                    return (
                      <Link key={p.id} href={`/projects/${p.id}`} style={{ ["--i" as string]: k } as React.CSSProperties}
                        className={`card card-hover block ${p.status === "done" ? "opacity-60" : ""}`}>
                        <div className="flex items-start gap-4">
                          <Ring percent={percent} size={60} stroke={6} delay={150 + k * 60} color={g.area.color} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="truncate text-lg font-black leading-tight" dir="auto">{p.name}</h3>
                              <span className={`chip ${p.status === "active" ? "bg-ink text-white" : "bg-mist text-neutral-600"}`}>{LABELS[p.status]}</span>
                            </div>
                            {p.description && <p className="mt-1 line-clamp-2 text-sm text-muted" dir="auto">{p.description}</p>}
                          </div>
                        </div>
                        <div className="mt-4 flex h-1.5 overflow-hidden rounded-full bg-mist">
                          <div style={{ width: `${seg("done")}%`, background: g.area.color }} />
                          <div className="bg-neutral-400" style={{ width: `${seg("doing")}%` }} />
                          <div className="bg-brand" style={{ width: `${seg("blocked")}%` }} />
                        </div>
                        <p className="mt-2 text-xs text-muted">{open} open · {done} done</p>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card"><Empty icon={FolderKanban}>No projects{area ? ` in ${area.name}` : ""} yet. Studies: one project per subject. Sport: “5 km by March”. Sahla: “Store campaign”.</Empty></div>
      )}
    </>
  );
}
