import Link from "next/link";
import { CalendarClock, CircleCheck, Search } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { listProjects, listTasks } from "@/lib/data";
import { addDays, today } from "@/lib/dates";
import { Empty, PageHeader, lookups } from "@/components/ui";
import { QuickAdd } from "@/components/quick-add";
import { TaskList } from "@/components/task-list";
import { ASSIGNEES, LABELS, TASK_STATUSES, type Task } from "@/lib/types";

export default async function TasksPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  await requireAuth();
  const { status, assignee, project, q } = searchParams;
  const { id: areaId, area, areas } = await currentArea();
  const [allProjects, tasks] = await Promise.all([
    listProjects(),
    listTasks({ area: areaId, status: status || undefined, assignee: assignee || undefined, projectId: project || undefined, q: q || undefined }),
  ]);
  const projects = areaId === "all" ? allProjects : allProjects.filter((p) => p.areaId === areaId);
  const lk = lookups(allProjects, areas);
  const params = (extra: Record<string, string | undefined>) => {
    const sp = new URLSearchParams(Object.entries({ ...searchParams, ...extra }).filter(([, v]) => v) as [string, string][]);
    const s = sp.toString();
    return s ? `/tasks?${s}` : "/tasks";
  };
  const here = params({});
  const t = today(), week = addDays(t, 7);
  const open = tasks.filter((x) => x.status !== "done");
  const groups: { title: string; items: Task[]; red?: boolean }[] = [
    { title: "Overdue", items: open.filter((x) => x.due && x.due < t), red: true },
    { title: "Today", items: open.filter((x) => x.due === t) },
    { title: "Next 7 days", items: open.filter((x) => x.due && x.due > t && x.due <= week) },
    { title: "Later", items: open.filter((x) => x.due && x.due > week) },
    { title: "No date", items: open.filter((x) => !x.due) },
  ];
  const done = tasks.filter((x) => x.status === "done").sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""));
  const tabs = [{ v: undefined as string | undefined, l: "All" }, ...TASK_STATUSES.map((s) => ({ v: s as string | undefined, l: LABELS[s] }))];

  return (
    <>
      <PageHeader title="Tasks" sub={`${open.length} open · ${done.length} done`} area={area} />
      <div className="mb-5">
        <QuickAdd projects={allProjects.map((p) => ({ id: p.id, name: p.name }))} areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} areaId={areaId} />
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-mist p-1">
          {tabs.map((tab) => {
            const on = status === tab.v || (!status && !tab.v);
            return (
              <Link key={tab.l} href={params({ status: tab.v })}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${on ? "bg-paper text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                {tab.l}
              </Link>
            );
          })}
        </div>
        <form method="get" className="flex flex-1 flex-wrap gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <div className="relative min-w-[160px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input name="q" defaultValue={q} placeholder="Search tasks" className="input pl-9" />
          </div>
          <select name="assignee" defaultValue={assignee ?? ""} className="input w-auto" aria-label="Assignee">
            <option value="">Anyone</option>
            {ASSIGNEES.map((a) => <option key={a} value={a}>{LABELS[a]}</option>)}
          </select>
          <select name="project" defaultValue={project ?? ""} className="input w-auto" aria-label="Project">
            <option value="">All projects</option>
            <option value="none">No project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button className="btn-ghost">Apply</button>
          {(q || assignee || project) && <Link href={params({ q: undefined, assignee: undefined, project: undefined })} className="btn-ghost">Clear</Link>}
        </form>
      </div>

      {status !== "done" && (
        <div className="space-y-4">
          {groups.filter((g) => g.items.length).map((g, gi) => (
            <section key={g.title} className="card animate-fade-up" style={{ animationDelay: `${gi * 60}ms` }}>
              <h2 className={`h2 mb-1 ${g.red ? "text-brand" : ""}`}>
                {g.red && <CalendarClock className="h-4 w-4" />} {g.title}
                <span className="rounded-full bg-mist px-2 text-[11px] font-semibold text-muted">{g.items.length}</span>
              </h2>
              <TaskList tasks={g.items} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back={here} />
            </section>
          ))}
          {!open.length && <div className="card"><Empty icon={CircleCheck}>No open tasks here. Add one above, or press N anywhere.</Empty></div>}
        </div>
      )}

      {done.length > 0 && (
        <details className="card mt-4" open={status === "done"}>
          <summary className="h2 cursor-pointer select-none">
            <CircleCheck className="h-4 w-4" /> Done <span className="rounded-full bg-mist px-2 text-[11px] font-semibold text-muted">{done.length}</span>
          </summary>
          <div className="mt-2"><TaskList tasks={done.slice(0, 100)} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back={here} /></div>
        </details>
      )}
    </>
  );
}
