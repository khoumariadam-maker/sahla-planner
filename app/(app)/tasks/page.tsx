import { TaskGroup, TaskGroups } from "@/components/task-motion";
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
      <div className="mb-4">
        <QuickAdd projects={allProjects.map((p) => ({ id: p.id, name: p.name, areaId: p.areaId }))} areas={areas.map((a) => ({ id: a.id, name: a.name, color: a.color }))} areaId={areaId} />
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <SegmentedLinks id="task-status" items={tabs.map((tab) => ({ href: params({ status: tab.v }), label: tab.l, active: status === tab.v || (!status && !tab.v) }))} />
        <form method="get" className="flex min-w-[240px] flex-1 flex-wrap items-center gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <div className="relative min-w-[132px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input name="q" defaultValue={q} placeholder="Search" className="input py-[7px] pl-9" type="search" />
          </div>
          <details className="relative" >
            <summary className="btn-ghost cursor-pointer">Filters{assignee || project ? " · On" : ""}</summary>
            <div className="absolute right-0 z-20 mt-2 grid w-56 gap-2 rounded-2xl border border-line bg-paper p-3">
          <AutoSelect name="assignee" defaultValue={assignee ?? ""} className="input w-auto py-[7px]" aria-label="Assignee">
            <option value="">Anyone</option>
            {ASSIGNEES.map((a) => <option key={a} value={a}>{LABELS[a]}</option>)}
          </AutoSelect>
          <AutoSelect name="project" defaultValue={project ?? ""} className="input w-auto py-[7px]" aria-label="Project">
            <option value="">All projects</option>
            <option value="none">No project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </AutoSelect>
            </div>
          </details>
          {filtered && (
            <Link href={params({ q: undefined, assignee: undefined, project: undefined })} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-mist hover:text-ink">
              <X className="h-3.5 w-3.5" /> Clear
            </Link>
          )}
        </form>
      </div>

      {status !== "done" && (
        <div className="space-y-4">
          <TaskGroups>{groups.filter((g) => g.items.length).map((g) => (
            <TaskGroup key={g.title}>
              <SectionHeader className="mb-1" count={g.items.length} title={<span className={g.red ? "text-brand" : ""}>{g.title}</span>} />
              <TaskList tasks={g.items} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back={here} />
            </TaskGroup>
          ))}</TaskGroups>
          {!open.length && <div className="card"><Empty>{filtered ? "No matching tasks" : "No open tasks"}</Empty></div>}
        </div>
      )}

      {!done.length && status === "done" && <div className="card"><Empty>No completed tasks</Empty><Link className="btn-ghost" href="/tasks">All tasks</Link></div>}
      {done.length > 0 && (
        <details className="card group/d mt-4 pb-3" open={status === "done"}>
          <summary className="h2 cursor-pointer select-none rounded-md">
            <ChevronRight className="h-4 w-4 text-neutral-400 group-open/d:rotate-90" />
            Done <span className="count">{done.length}</span>
          </summary>
          <div className="mt-2"><TaskList tasks={done.slice(0, 100)} projects={lk.projects} areas={lk.areas} showArea={areaId === "all"} back={here} /></div>
        </details>
      )}
    </>
  );
}
