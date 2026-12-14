import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { overview } from "@/lib/data";
import { AreaSelect, Empty, PageHeader, Ring } from "@/components/ui";
import { SubmitButton } from "@/components/client";
import { saveProjectAction } from "@/app/actions";
import { LABELS } from "@/lib/types";

export default async function ProjectsPage() {
  await requireAuth();
  const { id: areaId, area, areas } = await currentArea();
  const { perProject } = await overview(areaId);
  const groups = areas.map((a) => ({ area: a, items: perProject.filter((p) => p.project.areaId === a.id) })).filter((g) => g.items.length);

  return (
    <>
      <PageHeader title="Projects" sub={`${perProject.filter((p) => p.project.status === "active").length} active`} area={area} />
      <details className="mb-6">
        <summary className="btn w-fit cursor-pointer"><Plus className="h-4 w-4" /> New project</summary>
      <form action={saveProjectAction} className="card mt-3 grid gap-2 p-3 sm:grid-cols-[1fr_2fr_auto_auto]">
        <input name="name" required placeholder="Project name" className="input" dir="auto" />
        <input name="description" placeholder="Description" className="input" dir="auto" />
        <AreaSelect areas={areas} defaultValue={areaId} className="input sm:w-40" />
        <SubmitButton><Plus className="h-4 w-4" /> Create</SubmitButton>
      </form>
      </details>
      {groups.length ? (
        <div className="space-y-8">
          {groups.map((g) => {
            return (
              <section key={g.area.id}>
                {areaId === "all" && (
                  <h2 className="h2 mb-3">
                    {g.area.name} <span className="count">{g.items.length}</span>
                  </h2>
                )}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map(({ project: p, total, done, open, percent }) => {

                    return (
                      <Link key={p.id} href={`/projects/${p.id}`}
                        className={`card card-link block ${p.status === "done" ? "opacity-60" : ""}`}>
                        <div className="flex items-start gap-4">
                          <Ring percent={percent} size={48} stroke={4.5} color={g.area.color} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="truncate text-sm font-semibold leading-tight tracking-[-0.01em]" dir="auto">{p.name}</h3>
                              {p.status !== "active" && <span className="shrink-0 text-xs font-medium text-muted">{LABELS[p.status]}</span>}
                            </div>
                            {p.description && <p className="mt-1 line-clamp-2 text-sm text-muted" dir="auto">{p.description}</p>}
                          </div>
                        </div>

                        <p className="mt-2 text-xs tabular-nums text-muted">{open} open · {done} done</p>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card"><Empty>No projects yet</Empty></div>
      )}
    </>
  );
}
