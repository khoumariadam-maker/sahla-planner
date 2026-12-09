import Link from "next/link";
import { ChevronRight, Search, X } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { currentArea } from "@/lib/current-area";
import { listProjects, listTasks } from "@/lib/data";
import { addDays, today } from "@/lib/dates";
import { Empty, PageHeader, SectionHeader, lookups } from "@/components/ui";
import { AutoSelect } from "@/components/client";
import { SegmentedLinks } from "@/components/segmented";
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
  const filtered = !!(q || assignee || project);

  return (
    <>
      <PageHeader title="Tasks" sub={`${open.length} open · ${done.length} done`} area={area} />
      <div className="mb-5">
        <QuickAdd projects={allProjects.map((p) => ({ id: p.id, name: p.name }))} areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} areaId={areaId} />
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <SegmentedLinks id="task-status" items={tabs.map((tab) => ({ href: params({ status: tab.v }), label: tab.l, active: status === tab.v || (!status && !tab.v) }))} />
        <form method="get" className="flex flex-1 flex-wrap items-center gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input name="q" defaultValue={q} placeholder="Search tasks and press Enter" className="input py-[7px] pl-9" type="search" />
          </div>
          <AutoSelect name="assignee" defaultValue={assignee ?? ""} className="input w-auto py-[7px]" aria-label="Assignee">
            <option value="">Anyone</option>
            {ASSIGNEES.map((a) => <option key={a} value={a}>{LABELS[a]}</option>)}
          </AutoSelect>
          <AutoSelect name="project" defaultValue={project ?? ""} className="input w-auto py-[7px]" aria-label="Project">
            <option value="">All projects</option>
            <option value="none">No project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </AutoSelect>
          {filtered && (
            <Link href={params({ q: undefined, assignee: undefined, project: undefined })} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-mist hover:text-ink">
              <X className="h-3.5 w-3.5" /> Clear
            </Link>
          )}
        </form>
      </div>

      {status !== "done" && (
        <div className="space-y-5">
          {groups.filter((g) => g.items.length).map((g) => (
            <section key={g.title} className="card pb-3">
              <SectionHeader className="mb-1.5" count={g.items.length} title={<span className={g.red ? "text-brand" : ""}>{g.title}</span>} />
              <TaskList tasks={g.items} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back={here} />
            </section>
          ))}
          {!open.length && <div className="card"><Empty>{filtered ? "No open tasks match these filters." : "No open tasks here. Add one above, or press N anywhere."}</Empty></div>}
        </div>
      )}

      {done.length > 0 && (
        <details className="card group/d mt-5 pb-3" open={status === "done"}>
          <summary className="h2 cursor-pointer select-none rounded-md">
            <ChevronRight className="h-4 w-4 text-neutral-400 transition-transform duration-160 ease-out group-open/d:rotate-90" />
            Done <span className="count">{done.length}</span>
          </summary>
          <div className="mt-2"><TaskList tasks={done.slice(0, 100)} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back={here} /></div>
        </details>
      )}
    </>
  );
}
