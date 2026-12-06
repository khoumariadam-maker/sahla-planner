import Link from "next/link";
import { FolderKanban, Plus } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { listTasks, overview } from "@/lib/data";
import { Empty, PageHeader, Ring, Shell } from "@/components/ui";
import { SubmitButton } from "@/components/client";
import { saveProjectAction } from "@/app/actions";
import { LABELS } from "@/lib/types";

export default async function ProjectsPage() {
  await requireAuth();
  const [{ perProject }, tasks] = await Promise.all([overview(), listTasks()]);
  return (
    <Shell active="/projects">
      <PageHeader title="Projects" sub={`${perProject.filter((p) => p.project.status === "active").length} active`} />
      <form action={saveProjectAction} className="card mb-6 grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
        <input name="name" required placeholder="New project name" className="input" dir="auto" />
        <input name="description" placeholder="What is it about? (optional)" className="input" dir="auto" />
        <SubmitButton><Plus className="h-4 w-4" /> Create</SubmitButton>
      </form>
      {perProject.length ? (
        <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {perProject.map(({ project: p, total, done, open, percent }, i) => {
            const pt = tasks.filter((t) => t.projectId === p.id);
            const seg = (s: string) => (total ? (pt.filter((t) => t.status === s).length / total) * 100 : 0);
            return (
              <Link key={p.id} href={`/projects/${p.id}`} style={{ ["--i" as string]: i } as React.CSSProperties}
                className={`card card-hover block ${p.status === "done" ? "opacity-60" : ""}`}>
                <div className="flex items-start gap-4">
                  <Ring percent={percent} size={60} stroke={6} delay={150 + i * 60} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="truncate text-lg font-black leading-tight" dir="auto">{p.name}</h2>
                      <span className={`chip ${p.status === "active" ? "bg-ink text-white" : "bg-mist text-neutral-600"}`}>{LABELS[p.status]}</span>
                    </div>
                    {p.description && <p className="mt-1 line-clamp-2 text-sm text-muted" dir="auto">{p.description}</p>}
                  </div>
                </div>
                <div className="mt-4 flex h-1.5 overflow-hidden rounded-full bg-mist">
                  <div className="bg-ink" style={{ width: `${seg("done")}%` }} />
                  <div className="bg-neutral-500" style={{ width: `${seg("doing")}%` }} />
                  <div className="bg-brand" style={{ width: `${seg("blocked")}%` }} />
                </div>
                <p className="mt-2 text-xs text-muted">{open} open · {done} done</p>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="card"><Empty icon={FolderKanban}>No projects yet. Create one above, e.g. “Store campaign”, “Organic content”, “Landing page”.</Empty></div>
      )}
    </Shell>
  );
}
