import { store } from "./store";
import { areaColor } from "./area-style";
import { addDays, daysBetween, fmtDay, localDay, minutesLabel, nowHHMM, quarterOf, today, weekStart } from "./dates";
import {
  ASSIGNEES, GOAL_KINDS, GOAL_STATUSES, PRIORITIES, PROJECT_STATUSES, SAHLA, TASK_STATUSES, NT_BOOLS, NT_STAMPS, NT_TIMES,
  type Area, type Assignee, type CollectionName, type Collections, type Doc, type Goal, type Habit, type HabitCheck, type LogEntry,
  type Metric, type Priority, type Project, type ProjectStatus, type Repeat, type Session, type Settings, type Task, type TaskStatus,
} from "./types";

export { addDays, nowHHMM, today, weekStart };

// ------------------------------------------------------------ helpers
export function newId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}
const now = () => new Date().toISOString();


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
/** Number from a form/JSON value. Missing or empty means "not given" -> fallback (never 0). */
function num(v: unknown, fallback = 0): number {
  if (v === undefined || v === null || (typeof v === "string" && v.trim() === "")) return fallback;
  const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : fallback;
}
const byUpdated = <T extends { updatedAt?: string; createdAt: string }>(a: T, b: T) =>
  (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt);

/** "all" / undefined / "" = every area. */
export type AreaFilter = string | undefined;
const inArea = (f: AreaFilter) => (x: { areaId: string }) => !f || f === "all" || x.areaId === f;

/** Reads a collection and fills fields older records don't have (data from before areas existed goes to Sahla). */
async function all<C extends CollectionName>(c: C): Promise<Collections[C][]> {
  const rows = (await store().all(c)) as unknown as Record<string, unknown>[];
  return rows.map((r) => {
    const x: Record<string, unknown> = { ...r };
    if ("createdAt" in x && x.areaId === undefined && !["areas", "checks", "settings", "devices", "jobs", "keys"].includes(c)) x.areaId = SAHLA;
    if (c === "tasks") {
      if (x.repeat === undefined) x.repeat = null;
      if (x.seriesId === undefined) x.seriesId = null;
      if (x.remindAt === undefined) x.remindAt = null;
      if (x.reminded === undefined) x.reminded = null;
    }
    return x as unknown as Collections[C];
  });
}

// ------------------------------------------------------------ settings
const DEFAULT_SETTINGS: Settings = {
  id: "main", name: "", sahlaTarget: 50, focusMinutes: 25, breakMinutes: 5, weekStartsOn: 0, habitsSeeded: false,
  ntMorning: true, ntMorningAt: "07:00", ntEvening: true, ntEveningAt: "20:00", ntHabits: true, ntHabitsAt: "22:00",
  ntTasks: true, ntTimer: true, ntLastMorning: "", ntLastEvening: "", ntLastHabits: "", ntLastTick: "", updatedAt: "",
};
export async function getSettings(): Promise<Settings> {
  const s = await store().get("settings", "main");
  return { ...DEFAULT_SETTINGS, ...(s ?? {}) };
}
export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const prev = await getSettings();
  const s: Settings = {
    ...prev,
    name: patch.name === undefined ? prev.name : str(patch.name, 40),
    sahlaTarget: patch.sahlaTarget === undefined ? prev.sahlaTarget : Math.max(0, Math.min(100, Math.round(num(patch.sahlaTarget, prev.sahlaTarget)))),
    focusMinutes: patch.focusMinutes === undefined ? prev.focusMinutes : Math.max(5, Math.min(180, Math.round(num(patch.focusMinutes, 25)))),
    breakMinutes: patch.breakMinutes === undefined ? prev.breakMinutes : Math.max(1, Math.min(60, Math.round(num(patch.breakMinutes, 5)))),
    weekStartsOn: patch.weekStartsOn === undefined ? prev.weekStartsOn : [0, 1, 6].includes(Number(patch.weekStartsOn)) ? Number(patch.weekStartsOn) : prev.weekStartsOn,
    habitsSeeded: patch.habitsSeeded ?? prev.habitsSeeded,
    ...ntPatch(prev, patch),
    id: "main",
    updatedAt: now(),
  };
  await store().put("settings", s);
  return s;
}

/** Notification fields: switches stay booleans, times are "HH:MM", stamps are short strings. */
function ntPatch(prev: Settings, patch: Partial<Settings>) {
  const out: Record<string, unknown> = {};
  for (const k of NT_BOOLS) out[k] = patch[k] === undefined ? prev[k] : Boolean(patch[k]);
  for (const k of NT_TIMES) out[k] = patch[k] === undefined ? prev[k] : hhmm(patch[k]) ?? prev[k];
  for (const k of NT_STAMPS) out[k] = patch[k] === undefined ? prev[k] : String(patch[k]).slice(0, 40);
  return out as Pick<Settings, (typeof NT_BOOLS)[number] | (typeof NT_TIMES)[number] | (typeof NT_STAMPS)[number]>;
}
/** "7:5" / "07:05" / "7h05" -> "07:05"; anything else -> null. */
export function hhmm(v: unknown): string | null {
  const m = /^(\d{1,2})[:h](\d{2})$/.exec(String(v ?? "").trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return `${m[1].padStart(2, "0")}:${m[2]}`;
}

// ------------------------------------------------------------ areas
const DEFAULT_AREAS: Omit<Area, "createdAt">[] = [
  { id: SAHLA, name: "Sahla", icon: "store", color: "#E10600", order: 0, hidden: false },
  { id: "studies", name: "Studies", icon: "study", color: "#3358D4", order: 1, hidden: false },
  { id: "work", name: "Work", icon: "work", color: "#C27C0E", order: 2, hidden: false },
  { id: "sport", name: "Sport & health", icon: "sport", color: "#1D8A5F", order: 3, hidden: false },
  { id: "personal", name: "Personal", icon: "user", color: "#9A4A8C", order: 4, hidden: false },
];
export async function listAreas(opts: { includeHidden?: boolean } = {}): Promise<Area[]> {
  let areas = await store().all("areas");
  if (!areas.length) {
    const t = now();
    areas = DEFAULT_AREAS.map((a) => ({ ...a, createdAt: t }));
    for (const a of areas) await store().put("areas", a);
  }
  return areas
    .map((a) => ({ ...a, color: areaColor(a.color) }))
    .filter((a) => opts.includeHidden || !a.hidden)
    .sort((a, b) => (a.id === SAHLA ? -1 : b.id === SAHLA ? 1 : a.order - b.order));
}
/** Area by id, name or start of name ("stud" -> Studies). */
export async function findArea(ref: string | null | undefined): Promise<Area | null> {
  if (!ref) return null;
  const areas = await listAreas({ includeHidden: true });
  const r = ref.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  const slug = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  return areas.find((a) => a.id === ref) ?? areas.find((a) => slug(a.name) === r) ?? areas.find((a) => slug(a.name).startsWith(r)) ?? null;
}
async function areaIdOr(ref: unknown, fallback: string): Promise<string> {
  if (typeof ref !== "string" || !ref || ref === "all") return fallback;
  return (await findArea(ref))?.id ?? fallback;
}
/** Areas exactly as stored (real colours). listAreas() returns display colours; writes must start from these. */
async function storedAreas(): Promise<Area[]> {
  await listAreas({ includeHidden: true }); // creates the defaults the first time
  return (await store().all("areas")).sort((a, b) => (a.id === SAHLA ? -1 : b.id === SAHLA ? 1 : a.order - b.order));
}
export async function saveArea(input: Partial<Area>): Promise<Area> {
  const areas = await storedAreas();
  const prev = input.id ? areas.find((a) => a.id === input.id) ?? null : null;
  const name = str(input.name, 40, prev?.name ?? "");
  if (!name) throw new Error("Area name is required");
  const a: Area = {
    id: prev?.id ?? newId(),
    name,
    icon: str(input.icon, 20, prev?.icon ?? "sparkles"),
    color: /^#[0-9a-fA-F]{6}$/.test(String(input.color)) ? String(input.color) : prev?.color ?? "#0A0A0A",
    order: prev?.order ?? Math.max(0, ...areas.map((x) => x.order)) + 1,
    hidden: prev?.id === SAHLA ? false : input.hidden ?? prev?.hidden ?? false, // Sahla can't be hidden
    createdAt: prev?.createdAt ?? now(),
  };
  await store().put("areas", a);
  return a;
}
export async function moveArea(id: string, dir: -1 | 1): Promise<void> {
  const areas = (await storedAreas()).filter((a) => a.id !== SAHLA);
  const i = areas.findIndex((a) => a.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= areas.length) return;
  [areas[i], areas[j]] = [areas[j], areas[i]];
  for (const [k, a] of areas.entries()) await store().put("areas", { ...a, order: k + 1 });
}

// ------------------------------------------------------------ projects
export async function listProjects(area?: AreaFilter): Promise<Project[]> {
  const order: Record<ProjectStatus, number> = { active: 0, paused: 1, done: 2 };
  return (await all("projects")).filter(inArea(area)).sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name));
}
export async function getProject(id: string): Promise<Project | null> {
  return (await all("projects")).find((p) => p.id === id) ?? null;
}
/** Find a project by id or (case-insensitive) name. */
export async function findProject(ref: string | null | undefined): Promise<Project | null> {
  if (!ref) return null;
  const list = await all("projects");
  const r = ref.trim().toLowerCase();
  return list.find((p) => p.id === ref) ?? list.find((p) => p.name.toLowerCase() === r) ?? null;
}
export async function saveProject(input: Partial<Project> & { area?: string }): Promise<Project> {
  const prev = input.id ? await getProject(input.id) : null;
  const name = str(input.name, 120, prev?.name ?? "");
  if (!name) throw new Error("Project name is required");
  const p: Project = {
    id: prev?.id ?? newId(),
    areaId: await areaIdOr(input.areaId ?? input.area, prev?.areaId ?? SAHLA),
    name,
    description: str(input.description, 2000, prev?.description ?? ""),
    status: oneOf(PROJECT_STATUSES, input.status, prev?.status ?? "active"),
    createdAt: prev?.createdAt ?? now(),
    updatedAt: now(),
  };
  await store().put("projects", p);
  if (prev && prev.areaId !== p.areaId) {
    // moving a project moves its tasks and docs with it
    for (const t of await all("tasks")) if (t.projectId === p.id) await store().put("tasks", { ...t, areaId: p.areaId });
    for (const d of await all("docs")) if (d.projectId === p.id) await store().put("docs", { ...d, areaId: p.areaId });
  }
  return p;
}
export async function deleteProject(id: string): Promise<void> {
  const s = store();
  for (const t of await all("tasks")) if (t.projectId === id) await s.put("tasks", { ...t, projectId: null });
  for (const d of await all("docs")) if (d.projectId === id) await s.put("docs", { ...d, projectId: null });
  await s.del("projects", id);
}

// ------------------------------------------------------------ recurring
export function nextDue(r: Repeat, from: string): string {
  if (r.freq === "daily") return addDays(from, 1);
  if (r.freq === "monthly") {
    const [y, m, d] = from.split("-").map(Number);
    const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1;
    const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
    return `${ny}-${String(nm).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
  }
  const days = r.days?.length ? r.days : null;
  if (!days) return addDays(from, 7);
  for (let i = 1; i <= 7; i++) {
    const c = addDays(from, i);
    if (days.includes(new Date(c + "T12:00:00Z").getUTCDay())) return c;
  }
  return addDays(from, 7);
}
function cleanRepeat(v: unknown): Repeat | null {
  if (!v || typeof v !== "object") return null;
  const r = v as Repeat;
  if (!["daily", "weekly", "monthly"].includes(r.freq)) return null;
  const days = Array.isArray(r.days) ? Array.from(new Set(r.days.map(Number).filter((d) => d >= 0 && d <= 6))).sort() : undefined;
  return r.freq === "weekly" && days?.length ? { freq: "weekly", days } : { freq: r.freq };
}
export function repeatLabel(r: Repeat | null): string {
  if (!r) return "";
  if (r.freq === "weekly" && r.days?.length) return "Every " + r.days.map((d) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]).join(", ");
  return { daily: "Every day", weekly: "Every week", monthly: "Every month" }[r.freq];
}

// ------------------------------------------------------------ tasks
export interface TaskFilter {
  area?: AreaFilter;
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
  return (await all("tasks"))
    .filter(inArea(f.area))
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
export async function getTask(id: string): Promise<Task | null> {
  return (await all("tasks")).find((t) => t.id === id) ?? null;
}
export async function saveTask(input: Partial<Task> & { area?: string }): Promise<Task> {
  const prev = input.id ? await getTask(input.id) : null;
  if (input.id && !prev) throw new Error(`Task ${input.id} not found`);
  const title = str(input.title, 200, prev?.title ?? "");
  if (!title) throw new Error("Task title is required");
  const status = oneOf(TASK_STATUSES, input.status, prev?.status ?? "todo");
  const projectId = input.projectId === undefined ? prev?.projectId ?? null : input.projectId || null;
  const project = projectId ? await getProject(projectId) : null;
  // area: explicit > project's area > previous > Sahla
  const explicit = input.areaId ?? input.area;
  const areaId = explicit ? await areaIdOr(explicit, prev?.areaId ?? SAHLA) : project?.areaId ?? prev?.areaId ?? SAHLA;
  const repeat = input.repeat === undefined ? prev?.repeat ?? null : cleanRepeat(input.repeat);
  const remindAt = input.remindAt === undefined ? prev?.remindAt ?? null : hhmm(input.remindAt);
  const t: Task = {
    id: prev?.id ?? newId(),
    areaId: project ? project.areaId : areaId,
    projectId,
    title,
    notes: input.notes === undefined ? prev?.notes ?? "" : str(input.notes, 20000),
    status,
    priority: oneOf(PRIORITIES, input.priority, prev?.priority ?? "medium"),
    assignee: oneOf(ASSIGNEES, input.assignee, prev?.assignee ?? "owner"),
    due: input.due === undefined ? prev?.due ?? null : dateOrNull(input.due),
    repeat,
    seriesId: prev?.seriesId ?? (repeat ? newId() : null),
    createdAt: prev?.createdAt ?? now(),
    updatedAt: now(),
    doneAt: status === "done" ? prev?.doneAt ?? now() : null,
    remindAt,
    reminded: prev?.reminded ?? null,
  };
  if (t.repeat && !t.seriesId) t.seriesId = newId();
  if (t.repeat && !t.due) t.due = today();
  // a reminder time needs a day: without a due date it means today (or tomorrow if that time has passed)
  if (t.remindAt && !t.due) t.due = t.remindAt >= nowHHMM() ? today() : addDays(today(), 1);
  await store().put("tasks", t);
  // recurring: completing one creates the next (once per series)
  if (t.repeat && t.status === "done" && prev?.status !== "done") {
    const tasks = await all("tasks");
    const pending = tasks.some((x) => x.seriesId === t.seriesId && x.id !== t.id && x.status !== "done");
    if (!pending) {
      let due = nextDue(t.repeat, t.due ?? today());
      while (due < today()) due = nextDue(t.repeat, due); // don't create a task that's already late
      const next: Task = { ...t, id: newId(), status: "todo", due, doneAt: null, reminded: null, createdAt: now(), updatedAt: now() };
      await store().put("tasks", next);
    }
  }
  return t;
}
export async function deleteTask(id: string) {
  await store().del("tasks", id);
}

// ------------------------------------------------------------ docs
export async function listDocs(opts: { projectId?: string | null; area?: AreaFilter } = {}): Promise<Doc[]> {
  return (await all("docs"))
    .filter(inArea(opts.area))
    .filter((d) => opts.projectId === undefined || d.projectId === opts.projectId)
    .sort(byUpdated);
}
export async function getDoc(id: string): Promise<Doc | null> {
  return (await all("docs")).find((d) => d.id === id) ?? null;
}
export async function saveDoc(input: Partial<Doc> & { area?: string }): Promise<Doc> {
  const prev = input.id ? await getDoc(input.id) : null;
  if (input.id && !prev) throw new Error(`Doc ${input.id} not found`);
  const title = str(input.title, 200, prev?.title ?? "");
  if (!title) throw new Error("Doc title is required");
  const projectId = input.projectId === undefined ? prev?.projectId ?? null : input.projectId || null;
  const project = projectId ? await getProject(projectId) : null;
  const d: Doc = {
    id: prev?.id ?? newId(),
    areaId: project?.areaId ?? (await areaIdOr(input.areaId ?? input.area, prev?.areaId ?? SAHLA)),
    projectId,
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
export async function listLogs(opts: { limit?: number; projectId?: string; area?: AreaFilter } = {}): Promise<LogEntry[]> {
  return (await all("logs"))
    .filter(inArea(opts.area))
    .filter((l) => !opts.projectId || l.projectId === opts.projectId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, opts.limit ?? 500);
}
export async function addLog(input: { text?: string; date?: string; projectId?: string | null; author?: string; area?: string }): Promise<LogEntry> {
  const text = str(input.text, 5000);
  if (!text) throw new Error("Log text is required");
  const project = input.projectId ? await getProject(input.projectId) : null;
  const l: LogEntry = {
    id: newId(),
    areaId: project?.areaId ?? (await areaIdOr(input.area, SAHLA)),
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
export async function listMetrics(opts: { name?: string; area?: AreaFilter } = {}): Promise<Metric[]> {
  return (await all("metrics"))
    .filter(inArea(opts.area))
    .filter((m) => !opts.name || m.name.toLowerCase() === opts.name.toLowerCase())
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
}
export async function metricNames(): Promise<string[]> {
  return Array.from(new Set((await all("metrics")).map((m) => m.name))).sort();
}
export async function addMetric(input: { name?: string; value?: unknown; date?: string; note?: string; area?: string }): Promise<Metric> {
  const name = str(input.name, 60);
  const value = num(input.value, NaN);
  if (!name) throw new Error("Metric name is required");
  if (!Number.isFinite(value)) throw new Error("Metric value must be a number");
  // a metric name keeps the area it was first recorded in, unless one is given
  const existing = (await all("metrics")).find((m) => m.name.toLowerCase() === name.toLowerCase());
  const m: Metric = {
    id: newId(), areaId: await areaIdOr(input.area, existing?.areaId ?? SAHLA),
    date: dateOrNull(input.date) ?? today(), name, value, note: str(input.note, 500), createdAt: now(),
  };
  await store().put("metrics", m);
  return m;
}
export async function deleteMetric(id: string) {
  await store().del("metrics", id);
}

// ------------------------------------------------------------ habits
export async function listHabits(opts: { area?: AreaFilter; includeArchived?: boolean } = {}): Promise<Habit[]> {
  const s = await getSettings();
  if (!s.habitsSeeded) {
    const t = now();
    await store().put("habits", {
      id: "sahla-minimum", areaId: SAHLA, name: "Sahla minimum: 1 task done", icon: "store", frequency: "daily", target: 1,
      kind: "sahla-task", order: 0, archived: false, createdAt: t,
    });
    await saveSettings({ habitsSeeded: true });
  }
  return (await all("habits"))
    .filter(inArea(opts.area))
    .filter((h) => opts.includeArchived || !h.archived)
    .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
}
export async function saveHabit(input: Partial<Habit> & { area?: string }): Promise<Habit> {
  const habits = await all("habits");
  const prev = input.id ? habits.find((h) => h.id === input.id) ?? null : null;
  const name = str(input.name, 80, prev?.name ?? "");
  if (!name) throw new Error("Habit name is required");
  const frequency = input.frequency === "weekly" ? "weekly" : input.frequency === "daily" ? "daily" : prev?.frequency ?? "daily";
  const h: Habit = {
    id: prev?.id ?? newId(),
    areaId: await areaIdOr(input.areaId ?? input.area, prev?.areaId ?? SAHLA),
    name,
    icon: str(input.icon, 20, prev?.icon ?? "target"),
    frequency,
    target: frequency === "daily" ? 7 : Math.max(1, Math.min(7, Math.round(num(input.target, prev?.target ?? 3)))),
    kind: prev?.kind ?? "manual",
    order: prev?.order ?? habits.length,
    archived: input.archived ?? prev?.archived ?? false,
    createdAt: prev?.createdAt ?? now(),
  };
  await store().put("habits", h);
  return h;
}
export async function deleteHabit(id: string) {
  const s = store();
  for (const c of await s.all("checks")) if (c.habitId === id) await s.del("checks", c.id);
  await s.del("habits", id);
}
/** Check / un-check a habit for a day. Returns the new state. */
export async function toggleCheck(habitId: string, date: string = today()): Promise<boolean> {
  const d = dateOrNull(date) ?? today();
  if (d > today()) throw new Error("Can't check a habit in the future");
  const habit = (await all("habits")).find((h) => h.id === habitId);
  if (!habit) throw new Error("Habit not found");
  if (habit.kind !== "manual") throw new Error("This habit is checked automatically");
  const id = `${habitId}_${d}`;
  const existing = await store().get("checks", id);
  if (existing) {
    await store().del("checks", id);
    return false;
  }
  await store().put("checks", { id, habitId, date: d, createdAt: now() } satisfies HabitCheck);
  return true;
}

/** Set a habit's check for a day to done / not done (idempotent: safe to repeat). */
export async function setCheck(habitId: string, date: string = today(), done = true): Promise<boolean> {
  const d = dateOrNull(date) ?? today();
  if (d > today()) throw new Error("Can't check a habit in the future");
  const habit = (await all("habits")).find((h) => h.id === habitId);
  if (!habit) throw new Error("Habit not found");
  if (habit.kind !== "manual") throw new Error(`"${habit.name}" is checked automatically when a Sahla task is done`);
  const id = `${habitId}_${d}`;
  const existing = await store().get("checks", id);
  if (done && !existing) await store().put("checks", { id, habitId, date: d, createdAt: now() } satisfies HabitCheck);
  if (!done && existing) await store().del("checks", id);
  return done;
}
/** Habit by id or name (or start of the name). */
export async function findHabit(ref: string | null | undefined): Promise<Habit | null> {
  if (!ref) return null;
  const list = await all("habits");
  const r = ref.trim().toLowerCase();
  return list.find((h) => h.id === ref) ?? list.find((h) => h.name.toLowerCase() === r) ?? list.find((h) => h.name.toLowerCase().startsWith(r)) ?? null;
}

export interface HabitStat {
  habit: Habit;
  dates: Set<string>;
  doneToday: boolean;
  streak: number; // days (daily) or weeks (weekly)
  weekCount: number;
  weekTarget: number;
  best: number;
}
export function habitStats(habits: Habit[], checks: HabitCheck[], tasks: Task[], weekStartsOn: number): HabitStat[] {
  const t = today();
  const ws = weekStart(weekStartsOn);
  const sahlaDays = new Set(tasks.filter((x) => x.areaId === SAHLA && x.status === "done" && x.doneAt).map((x) => localDay(x.doneAt!)));
  return habits.map((h) => {
    const dates = h.kind === "sahla-task" ? sahlaDays : new Set(checks.filter((c) => c.habitId === h.id).map((c) => c.date));
    const weekCount = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter((d) => dates.has(d)).length;
    let streak = 0, best = 0;
    if (h.frequency === "daily") {
      for (let d = dates.has(t) ? t : addDays(t, -1); dates.has(d); d = addDays(d, -1)) streak++;
      // best run over the last year
      let run = 0;
      for (let i = 365; i >= 0; i--) { if (dates.has(addDays(t, -i))) { run++; best = Math.max(best, run); } else run = 0; }
    } else {
      const met = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i)).filter((d) => dates.has(d)).length >= h.target;
      let w = met(ws) ? ws : addDays(ws, -7);
      while (met(w)) { streak++; w = addDays(w, -7); }
      let run = 0;
      for (let i = 52; i >= 0; i--) { if (met(addDays(ws, -7 * i))) { run++; best = Math.max(best, run); } else run = 0; }
    }
    return { habit: h, dates, doneToday: dates.has(t), streak, weekCount, weekTarget: h.frequency === "daily" ? 7 : h.target, best: Math.max(best, streak) };
  });
}
export async function habitsWithStats(area?: AreaFilter) {
  const [habits, checks, tasks, s] = await Promise.all([listHabits({ area }), all("checks"), all("tasks"), getSettings()]);
  return habitStats(habits, checks, tasks, s.weekStartsOn);
}

// ------------------------------------------------------------ goals
export async function listGoals(opts: { area?: AreaFilter; status?: string } = {}): Promise<Goal[]> {
  const order: Record<string, number> = { active: 0, achieved: 1, dropped: 2 };
  return (await all("goals"))
    .filter(inArea(opts.area))
    .filter((g) => !opts.status || g.status === opts.status)
    .sort((a, b) => order[a.status] - order[b.status] || a.endDate.localeCompare(b.endDate));
}
export async function saveGoal(input: Partial<Goal> & { area?: string }): Promise<Goal> {
  const goals = await all("goals");
  const prev = input.id ? goals.find((g) => g.id === input.id) ?? null : null;
  const title = str(input.title, 160, prev?.title ?? "");
  if (!title) throw new Error("Goal title is required");
  const q = quarterOf();
  const kind = oneOf(GOAL_KINDS, input.kind, prev?.kind ?? "manual");
  const startDate = dateOrNull(input.startDate) ?? prev?.startDate ?? q.start;
  const endDate = dateOrNull(input.endDate) ?? prev?.endDate ?? q.end;
  if (endDate < startDate) throw new Error("The end date is before the start date");
  const g: Goal = {
    id: prev?.id ?? newId(),
    areaId: await areaIdOr(input.areaId ?? input.area, prev?.areaId ?? SAHLA),
    title,
    why: input.why === undefined ? prev?.why ?? "" : str(input.why, 1000),
    kind,
    startDate,
    endDate,
    target: Math.max(0, num(input.target, prev?.target ?? 100)),
    unit: input.unit === undefined ? prev?.unit ?? "" : str(input.unit, 20),
    metricName: input.metricName === undefined ? prev?.metricName ?? "" : str(input.metricName, 60),
    metricMode: input.metricMode === "latest" ? "latest" : input.metricMode === "sum" ? "sum" : prev?.metricMode ?? "sum",
    projectId: input.projectId === undefined ? prev?.projectId ?? null : input.projectId || null,
    manualValue: input.manualValue === undefined ? prev?.manualValue ?? 0 : num(input.manualValue, 0),
    status: oneOf(GOAL_STATUSES, input.status, prev?.status ?? "active"),
    createdAt: prev?.createdAt ?? now(),
    updatedAt: now(),
  };
  if (g.kind === "metric" && !g.metricName) throw new Error("Pick the metric this goal follows");
  if (g.kind === "tasks" && !g.projectId) throw new Error("Pick the project this goal follows");
  await store().put("goals", g);
  return g;
}
export async function deleteGoal(id: string) {
  await store().del("goals", id);
}
/** Goal by id or title (or start of the title). */
export async function findGoal(ref: string | null | undefined): Promise<Goal | null> {
  if (!ref) return null;
  const list = await all("goals");
  const r = ref.trim().toLowerCase();
  return list.find((g) => g.id === ref) ?? list.find((g) => g.title.toLowerCase() === r) ?? list.find((g) => g.title.toLowerCase().startsWith(r)) ?? null;
}
export interface GoalProgress {
  goal: Goal;
  value: number;
  target: number;
  percent: number; // 0–100
  timePercent: number; // share of the period already passed
  daysLeft: number;
  onTrack: boolean;
}
export function goalProgress(g: Goal, metrics: Metric[], tasks: Task[]): GoalProgress {
  let value = 0, target = g.target;
  if (g.kind === "metric") {
    const series = metrics.filter((m) => m.name.toLowerCase() === g.metricName.toLowerCase() && m.date >= g.startDate && m.date <= g.endDate)
      .sort((a, b) => a.date.localeCompare(b.date));
    value = g.metricMode === "latest" ? series[series.length - 1]?.value ?? 0 : series.reduce((s, m) => s + m.value, 0);
  } else if (g.kind === "tasks") {
    const pt = tasks.filter((t) => t.projectId === g.projectId);
    value = pt.filter((t) => t.status === "done").length;
    target = pt.length;
  } else value = g.manualValue;
  const percent = target > 0 ? Math.max(0, Math.min(100, Math.round((value / target) * 100))) : 0;
  const total = Math.max(1, daysBetween(g.startDate, g.endDate) + 1);
  const passed = Math.max(0, Math.min(total, daysBetween(g.startDate, today()) + 1));
  const timePercent = Math.round((passed / total) * 100);
  return {
    goal: g, value: Math.round(value * 100) / 100, target, percent, timePercent,
    daysLeft: Math.max(0, daysBetween(today(), g.endDate)), onTrack: g.status === "achieved" || percent >= timePercent - 10,
  };
}
export async function goalsWithProgress(area?: AreaFilter) {
  const [goals, metrics, tasks] = await Promise.all([listGoals({ area }), all("metrics"), all("tasks")]);
  return goals.map((g) => goalProgress(g, metrics, tasks));
}

// ------------------------------------------------------------ focus sessions
export async function addSession(input: { area?: string; taskId?: string | null; label?: string; minutes?: unknown; date?: string }): Promise<Session> {
  const minutes = Math.round(num(input.minutes, 0));
  if (minutes < 1 || minutes > 600) throw new Error("Session length must be 1–600 minutes");
  const date = dateOrNull(input.date) ?? today();
  if (date > today()) throw new Error("Can't log focus time in the future");
  const task = input.taskId ? await getTask(input.taskId) : null;
  const s: Session = {
    id: newId(),
    areaId: task?.areaId ?? (await areaIdOr(input.area, SAHLA)),
    taskId: task?.id ?? null,
    label: str(input.label, 120) || task?.title || "",
    minutes,
    date,
    createdAt: now(),
  };
  await store().put("sessions", s);
  return s;
}
export async function listSessions(from: string, to: string = today()): Promise<Session[]> {
  return (await all("sessions")).filter((s) => s.date >= from && s.date <= to).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
/** Focus minutes per area between two dates + Sahla's share vs the target. */
export async function balance(from: string, to: string = today()) {
  const [sessions, areas, s] = await Promise.all([listSessions(from, to), listAreas({ includeHidden: true }), getSettings()]);
  const total = sessions.reduce((a, x) => a + x.minutes, 0);
  const perArea = areas.map((a) => ({ area: a, minutes: sessions.filter((x) => x.areaId === a.id).reduce((m, x) => m + x.minutes, 0) }))
    .filter((x) => x.minutes > 0 || !x.area.hidden);
  const sahla = perArea.find((x) => x.area.id === SAHLA)?.minutes ?? 0;
  const share = total ? Math.round((sahla / total) * 100) : 0;
  return { total, perArea, sahlaMinutes: sahla, sahlaShare: share, target: s.sahlaTarget, below: total > 0 && share < s.sahlaTarget, sessions };
}

// ------------------------------------------------------------ overview (dashboard, Claude)
export async function overview(area?: AreaFilter) {
  const s = await getSettings();
  const [areas, projects, tasks, allLogs, metrics, habits, goals] = await Promise.all([
    listAreas(), listProjects(area), listTasks({ area }), listLogs({ limit: 2000, area }), listMetrics({ area }),
    habitsWithStats(area), goalsWithProgress(area),
  ]);
  const t = today();
  const ws = weekStart(s.weekStartsOn);
  const bal = await balance(ws);
  const open = tasks.filter((x) => x.status !== "done");
  const overdue = open.filter((x) => x.due && x.due < t);
  const dueSoon = open.filter((x) => x.due && x.due >= t && x.due <= addDays(t, 7));
  const doneDay = (x: Task) => (x.status === "done" && x.doneAt ? localDay(x.doneAt) : null);
  const doneThisWeek = tasks.filter((x) => (doneDay(x) ?? "") >= ws);
  const doneToday = tasks.filter((x) => doneDay(x) === t).length;
  const todayTasks = open.filter((x) => x.due === t);
  const activity = Array.from({ length: 14 }, (_, i) => {
    const day = addDays(t, i - 13);
    return { date: day, done: tasks.filter((x) => doneDay(x) === day).length, created: tasks.filter((x) => localDay(x.createdAt) === day).length };
  });
  const activeDays = new Set<string>([...tasks.map(doneDay).filter((d): d is string => !!d), ...allLogs.map((l) => l.date)]);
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
  const focus = [...open.filter((x) => x.status === "doing"), ...overdue, ...dueSoon].filter((x, i, arr) => arr.findIndex((y) => y.id === x.id) === i);
  const nextUp = open.filter((x) => !focus.some((f) => f.id === x.id)).slice(0, 8);
  const latestMetrics = Array.from(new Set(metrics.map((m) => m.name))).sort().map((name) => {
    const series = metrics.filter((m) => m.name === name);
    return { name, latest: series[series.length - 1], series };
  });
  const dueHabits = habits.filter((h) => h.habit.frequency === "daily" || h.weekCount < h.weekTarget || h.doneToday);
  return {
    today: t, weekStart: ws, settings: s, areas,
    counts: {
      open: open.length, doing: open.filter((x) => x.status === "doing").length, blocked: open.filter((x) => x.status === "blocked").length,
      overdue: overdue.length, doneThisWeek: doneThisWeek.length,
    },
    focus, nextUp, todayTasks, doneToday, activity, streak, statusCounts, overdue, dueSoon, doneThisWeek, perProject,
    recentLogs: allLogs.slice(0, 10), latestMetrics,
    habits, habitsToday: { due: dueHabits.length, done: dueHabits.filter((h) => h.doneToday).length },
    goals: goals.filter((g) => g.goal.status === "active"),
    balance: bal,
  };
}

/** Everything due or relevant today, across areas (Today page). */
export async function todayView(area?: AreaFilter) {
  const s = await getSettings();
  const [areas, tasks, habits, bal] = await Promise.all([listAreas(), listTasks({ area }), habitsWithStats(area), balance(weekStart(s.weekStartsOn))]);
  const t = today();
  const doneToday = tasks.filter((x) => x.status === "done" && x.doneAt && localDay(x.doneAt) === t);
  const open = tasks.filter((x) => x.status !== "done");
  const relevant = open.filter((x) => x.status === "doing" || (x.due && x.due <= t));
  return { today: t, settings: s, areas, relevant, doneToday, habits, balance: bal, upcoming: open.filter((x) => x.due && x.due > t && x.due <= addDays(t, 3)) };
}

/** Numbers for the weekly review. */
export async function weekNumbers(start: string) {
  const end = addDays(start, 6);
  const [areas, tasks, sessions, habits, metrics, goals] = await Promise.all([
    listAreas({ includeHidden: true }), all("tasks"), listSessions(start, end), habitsWithStats(), all("metrics"), goalsWithProgress(),
  ]);
  const done = tasks.filter((x) => x.status === "done" && x.doneAt && localDay(x.doneAt) >= start && localDay(x.doneAt) <= end);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i)).filter((d) => d <= today());
  const habitRate = habits.length && days.length
    ? Math.round((habits.reduce((a, h) => a + days.filter((d) => h.dates.has(d)).length / (h.habit.frequency === "daily" ? days.length : Math.max(1, h.habit.target)), 0) / habits.length) * 100)
    : 0;
  const byArea = areas.map((a) => ({
    area: a,
    done: done.filter((x) => x.areaId === a.id).length,
    minutes: sessions.filter((x) => x.areaId === a.id).reduce((m, x) => m + x.minutes, 0),
  }));
  const sahlaMetrics = Array.from(new Set(metrics.filter((m) => m.areaId === SAHLA).map((m) => m.name))).map((name) => {
    const inWeek = metrics.filter((m) => m.name === name && m.date >= start && m.date <= end);
    return { name, sum: inWeek.reduce((a, m) => a + m.value, 0), last: inWeek.sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.value ?? null };
  });
  return { start, end, done, byArea, totalMinutes: sessions.reduce((a, x) => a + x.minutes, 0), habitRate: Math.min(100, habitRate), sahlaMetrics, goals: goals.filter((g) => g.goal.status === "active") };
}

// ------------------------------------------------------------ weekly review (page, Claude)
/** Week to review by default: early in a new week (day 1–2) it's the week that just ended. */
export function defaultReviewStart(weekStartsOn: number): string {
  const current = weekStart(weekStartsOn);
  return daysBetween(current, today()) < 2 ? addDays(current, -7) : current;
}
/** Numbers + title + markdown summary for the week starting `start`. */
export async function weekReview(start: string) {
  const [n, s] = await Promise.all([weekNumbers(start), getSettings()]);
  const range = `${fmtDay(n.start, { day: "numeric", month: "short" })} → ${fmtDay(n.end, { day: "numeric", month: "short" })}`;
  const sahla = n.byArea.find((a) => a.area.id === SAHLA);
  const sahlaShare = n.totalMinutes ? Math.round(((sahla?.minutes ?? 0) / n.totalMinutes) * 100) : 0;
  const numbersMd = [
    "## Numbers",
    `- Tasks done: ${n.done.length}`,
    ...n.byArea.filter((a) => a.done || a.minutes).map((a) => `  - ${a.area.name}: ${a.done} done, ${minutesLabel(a.minutes)} focus`),
    `- Focus time: ${minutesLabel(n.totalMinutes)} (Sahla ${sahlaShare}%, target ${s.sahlaTarget}%)`,
    `- Habits: ${n.habitRate}%`,
    ...n.sahlaMetrics.map((m) => `- Sahla · ${m.name}: ${m.sum} this week${m.last !== null ? ` (last ${m.last})` : ""}`),
    ...n.goals.map((g) => `- Goal “${g.goal.title}”: ${g.percent}% (${g.onTrack ? "on track" : "behind"})`),
  ].join("\n");
  return { n, settings: s, range, title: `Weekly review · ${range}`, sahlaShare, numbersMd };
}
/** Saves a weekly review as a note (area Personal), optionally creating next week's top tasks. */
export async function saveReview(input: {
  start: string; wins?: string; blocks?: string; lessons?: string;
  top?: Record<string, string[]>; // area id or name -> up to 3 items
  createTasks?: boolean; author?: Assignee;
}): Promise<Doc> {
  const start = dateOrNull(input.start);
  if (!start) throw new Error("start must be YYYY-MM-DD");
  const { n, title, numbersMd } = await weekReview(start);
  const lines = [numbersMd, "", "## Wins", str(input.wins, 5000) || "-", "", "## What blocked me", str(input.blocks, 5000) || "-", "",
    "## Lessons", str(input.lessons, 5000) || "-", "", "## Top 3 next week"];
  const nextStart = addDays(n.end, 1);
  const areas = await listAreas({ includeHidden: true });
  const top: { area: Area; items: string[] }[] = [];
  for (const [ref, raw] of Object.entries(input.top ?? {})) {
    const area = areas.find((a) => a.id === ref) ?? (await findArea(ref));
    const items = (Array.isArray(raw) ? raw : []).map((x) => str(x, 200)).filter(Boolean).slice(0, 3);
    if (!area || !items.length) continue;
    const same = top.find((x) => x.area.id === area.id);
    if (same) same.items = [...same.items, ...items].slice(0, 3);
    else top.push({ area, items });
  }
  const rank = (a: Area) => areas.findIndex((x) => x.id === a.id);
  top.sort((a, b) => rank(a.area) - rank(b.area));
  for (const { area, items } of top) {
    lines.push(`### ${area.name}`, ...items.map((x) => `- [ ] ${x}`), "");
    if (input.createTasks) for (const x of items) await saveTask({ title: x, areaId: area.id, due: addDays(nextStart, 6), priority: "medium" });
  }
  const doc = await saveDoc({ title, body: lines.join("\n"), areaId: "personal" });
  await addLog({ text: `Weekly review done (${n.start} → ${n.end})`, area: "personal", author: input.author ?? "owner" });
  return doc;
}

// ------------------------------------------------------------ agenda (week planning)
/** Open tasks by due day for the next `days` days, plus what's overdue and undated. */
export async function agenda(opts: { from?: string; days?: number; area?: AreaFilter } = {}) {
  const from = dateOrNull(opts.from) ?? today();
  const days = Math.max(1, Math.min(31, Math.round(opts.days ?? 7)));
  const [tasks, areas, habits] = await Promise.all([listTasks({ area: opts.area, openOnly: true }), listAreas({ includeHidden: true }), listHabits({ area: opts.area })]);
  const areaName = (id: string) => areas.find((a) => a.id === id)?.name ?? id;
  const brief = (t: Task) => ({ id: t.id, title: t.title, area: areaName(t.areaId), status: t.status, priority: t.priority, due: t.due, repeat: repeatLabel(t.repeat) || undefined });
  return {
    from, to: addDays(from, days - 1),
    overdue: tasks.filter((t) => t.due && t.due < from).map(brief),
    days: Array.from({ length: days }, (_, i) => {
      const d = addDays(from, i);
      return { date: d, day: fmtDay(d), tasks: tasks.filter((t) => t.due === d).map(brief) };
    }),
    undated: tasks.filter((t) => !t.due).slice(0, 40).map(brief),
    dailyHabits: habits.filter((h) => h.frequency === "daily").map((h) => h.name),
    weeklyHabits: habits.filter((h) => h.frequency === "weekly").map((h) => `${h.name} (${h.target}×/week)`),
  };
}
