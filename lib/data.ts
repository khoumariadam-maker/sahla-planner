import { store } from "./store";
import {
  ASSIGNEES, PRIORITIES, PROJECT_STATUSES, TASK_STATUSES,
  type Assignee, type Doc, type LogEntry, type Metric, type Priority, type Project, type ProjectStatus, type Task, type TaskStatus,
} from "./types";

// ------------------------------------------------------------ helpers
export function newId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}
const now = () => new Date().toISOString();

import { addDays, today, weekStart } from "./dates";
export { addDays, today, weekStart };
/** Algeria-local date (YYYY-MM-DD) of an ISO timestamp. */
const localDay = (iso: string) => new Date(Date.parse(iso) + 3600_000).toISOString().slice(0, 10);

function str(v: unknown, max: number, fallback = ""): string {
  if (typeof v !== "string") return fallback;
  return v.trim().slice(0, max);
}
function oneOf<T extends readonly string[]>(list: T, v: unknown, fallback: T[number]): T[number] {
  return typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T[number]) : fallback;
}
function dateOrNull(v: unknown): string | null {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) ? v.trim() : null;
}
const byDate = <T extends { updatedAt?: string; createdAt: string }>(a: T, b: T) =>
  (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt);

// ------------------------------------------------------------ projects
export async function listProjects(): Promise<Project[]> {
  const order: Record<ProjectStatus, number> = { active: 0, paused: 1, done: 2 };
  return (await store().all("projects")).sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name));
}
export async function getProject(id: string) {
  return store().get("projects", id);
}
/** Find a project by id or (case-insensitive) name. */
export async function findProject(ref: string | null | undefined): Promise<Project | null> {
  if (!ref) return null;
  const all = await store().all("projects");
  const r = ref.trim().toLowerCase();
  return all.find((p) => p.id === ref) ?? all.find((p) => p.name.toLowerCase() === r) ?? null;
}
export async function saveProject(input: Partial<Project> & { name?: string }): Promise<Project> {
  const prev = input.id ? await getProject(input.id) : null;
  const name = str(input.name, 120, prev?.name ?? "");
  if (!name) throw new Error("Project name is required");
  const p: Project = {
    id: prev?.id ?? newId(),
    name,
    description: str(input.description, 2000, prev?.description ?? ""),
    status: oneOf(PROJECT_STATUSES, input.status, prev?.status ?? "active"),
    createdAt: prev?.createdAt ?? now(),
    updatedAt: now(),
  };
  await store().put("projects", p);
  return p;
}
export async function deleteProject(id: string): Promise<void> {
  const s = store();
  for (const t of await s.all("tasks")) if (t.projectId === id) await s.put("tasks", { ...t, projectId: null });
  for (const d of await s.all("docs")) if (d.projectId === id) await s.put("docs", { ...d, projectId: null });
  await s.del("projects", id);
}

// ------------------------------------------------------------ tasks
export interface TaskFilter {
  projectId?: string | null;
  status?: string;
  assignee?: string;
  q?: string;
  openOnly?: boolean;
}
export async function listTasks(f: TaskFilter = {}): Promise<Task[]> {
  const prio: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
  const st: Record<TaskStatus, number> = { doing: 0, blocked: 1, todo: 2, done: 3 };
  const q = f.q?.trim().toLowerCase();
  return (await store().all("tasks"))
    .filter((t) => f.projectId === undefined || (f.projectId === "none" ? !t.projectId : t.projectId === f.projectId))
    .filter((t) => !f.status || t.status === f.status)
    .filter((t) => !f.assignee || t.assignee === f.assignee)
    .filter((t) => !f.openOnly || t.status !== "done")
    .filter((t) => !q || t.title.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q))
    .sort((a, b) =>
      st[a.status] - st[b.status] ||
      (a.due ?? "9999").localeCompare(b.due ?? "9999") ||
      prio[a.priority] - prio[b.priority] ||
      b.createdAt.localeCompare(a.createdAt));
}
export async function getTask(id: string) {
  return store().get("tasks", id);
}
export async function saveTask(input: Partial<Task>): Promise<Task> {
  const prev = input.id ? await getTask(input.id) : null;
  if (input.id && !prev) throw new Error(`Task ${input.id} not found`);
  const title = str(input.title, 200, prev?.title ?? "");
  if (!title) throw new Error("Task title is required");
  const status = oneOf(TASK_STATUSES, input.status, prev?.status ?? "todo");
  const projectId = input.projectId === undefined ? prev?.projectId ?? null : input.projectId || null;
  const t: Task = {
    id: prev?.id ?? newId(),
    projectId,
    title,
    notes: input.notes === undefined ? prev?.notes ?? "" : str(input.notes, 20000),
    status,
    priority: oneOf(PRIORITIES, input.priority, prev?.priority ?? "medium"),
    assignee: oneOf(ASSIGNEES, input.assignee, prev?.assignee ?? "owner"),
    due: input.due === undefined ? prev?.due ?? null : dateOrNull(input.due),
    createdAt: prev?.createdAt ?? now(),
    updatedAt: now(),
    doneAt: status === "done" ? prev?.doneAt ?? now() : null,
  };
  await store().put("tasks", t);
  return t;
}
export async function deleteTask(id: string) {
  await store().del("tasks", id);
}

// ------------------------------------------------------------ docs
export async function listDocs(projectId?: string | null): Promise<Doc[]> {
  return (await store().all("docs"))
    .filter((d) => projectId === undefined || d.projectId === projectId)
    .sort(byDate);
}
export async function getDoc(id: string) {
  return store().get("docs", id);
}
export async function saveDoc(input: Partial<Doc>): Promise<Doc> {
  const prev = input.id ? await getDoc(input.id) : null;
  if (input.id && !prev) throw new Error(`Doc ${input.id} not found`);
  const title = str(input.title, 200, prev?.title ?? "");
  if (!title) throw new Error("Doc title is required");
  const d: Doc = {
    id: prev?.id ?? newId(),
    projectId: input.projectId === undefined ? prev?.projectId ?? null : input.projectId || null,
    title,
    body: input.body === undefined ? prev?.body ?? "" : str(input.body, 200000),
    createdAt: prev?.createdAt ?? now(),
    updatedAt: now(),
  };
  await store().put("docs", d);
  return d;
}
export async function deleteDoc(id: string) {
  await store().del("docs", id);
}

// ------------------------------------------------------------ log
export async function listLogs(opts: { limit?: number; projectId?: string } = {}): Promise<LogEntry[]> {
  return (await store().all("logs"))
    .filter((l) => !opts.projectId || l.projectId === opts.projectId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, opts.limit ?? 500);
}
export async function addLog(input: { text?: string; date?: string; projectId?: string | null; author?: string }): Promise<LogEntry> {
  const text = str(input.text, 5000);
  if (!text) throw new Error("Log text is required");
  const l: LogEntry = {
    id: newId(),
    date: dateOrNull(input.date) ?? today(),
    text,
    projectId: input.projectId || null,
    author: oneOf(ASSIGNEES, input.author, "owner") as Assignee,
    createdAt: now(),
  };
  await store().put("logs", l);
  return l;
}
export async function deleteLog(id: string) {
  await store().del("logs", id);
}

// ------------------------------------------------------------ metrics
export async function listMetrics(name?: string): Promise<Metric[]> {
  return (await store().all("metrics"))
    .filter((m) => !name || m.name.toLowerCase() === name.toLowerCase())
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
}
export async function metricNames(): Promise<string[]> {
  return Array.from(new Set((await store().all("metrics")).map((m) => m.name))).sort();
}
export async function addMetric(input: { name?: string; value?: unknown; date?: string; note?: string }): Promise<Metric> {
  const name = str(input.name, 60);
  const value = typeof input.value === "number" ? input.value : Number(String(input.value ?? "").replace(",", "."));
  if (!name) throw new Error("Metric name is required");
  if (!Number.isFinite(value)) throw new Error("Metric value must be a number");
  const m: Metric = { id: newId(), date: dateOrNull(input.date) ?? today(), name, value, note: str(input.note, 500), createdAt: now() };
  await store().put("metrics", m);
  return m;
}
export async function deleteMetric(id: string) {
  await store().del("metrics", id);
}

// ------------------------------------------------------------ overview
export async function overview() {
  const [projects, tasks, allLogs, metrics] = await Promise.all([
    listProjects(), listTasks(), listLogs({ limit: 2000 }), store().all("metrics"),
  ]);
  const logs = allLogs.slice(0, 10);
  const t = today();
  const ws = weekStart();
  const open = tasks.filter((x) => x.status !== "done");
  const overdue = open.filter((x) => x.due && x.due < t);
  const dueSoon = open.filter((x) => x.due && x.due >= t && x.due <= addDays(t, 7));
  const doneDay = (x: Task) => (x.status === "done" && x.doneAt ? localDay(x.doneAt) : null);
  const doneThisWeek = tasks.filter((x) => (doneDay(x) ?? "") >= ws);
  const doneToday = tasks.filter((x) => doneDay(x) === t).length;
  const todayTasks = open.filter((x) => x.due === t);

  // activity: tasks done + tasks created per day, last 14 days
  const activity = Array.from({ length: 14 }, (_, i) => {
    const day = addDays(t, i - 13);
    return {
      date: day,
      done: tasks.filter((x) => doneDay(x) === day).length,
      created: tasks.filter((x) => localDay(x.createdAt) === day).length,
    };
  });
  // streak: consecutive days (ending today, or yesterday if nothing yet today) with a done task or a log entry
  const activeDays = new Set<string>([
    ...tasks.map(doneDay).filter((d): d is string => !!d),
    ...allLogs.map((l) => l.date),
  ]);
  let streak = 0;
  for (let d = activeDays.has(t) ? t : addDays(t, -1); activeDays.has(d); d = addDays(d, -1)) streak++;
  const statusCounts = {
    todo: tasks.filter((x) => x.status === "todo").length,
    doing: tasks.filter((x) => x.status === "doing").length,
    blocked: tasks.filter((x) => x.status === "blocked").length,
    done: tasks.filter((x) => x.status === "done").length,
  };
  const perProject = projects.map((p) => {
    const pt = tasks.filter((x) => x.projectId === p.id);
    const done = pt.filter((x) => x.status === "done").length;
    return { project: p, total: pt.length, done, open: pt.length - done, percent: pt.length ? Math.round((done / pt.length) * 100) : 0 };
  });
  const focus = [...open.filter((x) => x.status === "doing"), ...overdue, ...dueSoon].filter(
    (x, i, arr) => arr.findIndex((y) => y.id === x.id) === i,
  );
  const nextUp = open.filter((x) => !focus.some((f) => f.id === x.id)).slice(0, 8);
  const latestMetrics = Array.from(new Set(metrics.map((m) => m.name))).sort().map((name) => {
    const series = metrics.filter((m) => m.name === name).sort((a, b) => a.date.localeCompare(b.date));
    return { name, latest: series[series.length - 1], series };
  });
  return {
    today: t,
    weekStart: ws,
    counts: {
      open: open.length,
      doing: open.filter((x) => x.status === "doing").length,
      blocked: open.filter((x) => x.status === "blocked").length,
      overdue: overdue.length,
      doneThisWeek: doneThisWeek.length,
    },
    focus,
    nextUp,
    todayTasks,
    doneToday,
    activity,
    streak,
    statusCounts,
    overdue,
    dueSoon,
    doneThisWeek,
    perProject,
    recentLogs: logs,
    latestMetrics,
  };
}
