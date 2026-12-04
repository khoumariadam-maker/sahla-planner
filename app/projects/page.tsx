import Link from "next/link";
import { requireAuth } from "@/lib/session";
import { overview } from "@/lib/data";
import { Bar, Empty, Shell } from "@/components/ui";
import { SubmitButton } from "@/components/client";
import { saveProjectAction } from "@/app/actions";
import { LABELS } from "@/lib/types";

export default async function ProjectsPage() {
  await requireAuth();
  const { perProject } = await overview();
  return (
    <Shell active="/projects">
      <h1 className="h1 mb-4">Projects</h1>
      <form action={saveProjectAction} className="card mb-6 grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
        <input name="name" required placeholder="New project name" className="input" dir="auto" />
        <input name="description" placeholder="What is it about? (optional)" className="input" dir="auto" />
        <SubmitButton>Create</SubmitButton>
      </form>
      {perProject.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {perProject.map(({ project: p, total, done, open, percent }) => (
            <Link key={p.id} href={`/projects/${p.id}`} className={`card block transition hover:border-ink ${p.status === "done" ? "opacity-60" : ""}`}>
              <div className="mb-1 flex items-start justify-between gap-2">
                <h2 className="text-lg font-black leading-tight" dir="auto">{p.name}</h2>
                <span className={`chip ${p.status === "active" ? "bg-ink text-white" : "bg-mist text-neutral-600"}`}>{LABELS[p.status]}</span>
              </div>
              {p.description && <p className="mb-3 line-clamp-2 text-sm text-muted" dir="auto">{p.description}</p>}
              <Bar percent={percent} />
              <p className="mt-2 text-xs text-muted">{done} done · {open} open · {percent}%</p>
            </Link>
          ))}
        </div>
      ) : (
        <Empty>No projects yet. Create one above (e.g. “Store campaign”, “Organic content”, “Landing page”).</Empty>
      )}
    </Shell>
  );
}
