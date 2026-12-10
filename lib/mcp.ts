import {
  addLog, addMetric, addSession, agenda, defaultReviewStart, findArea, findGoal, findHabit, findProject, getDoc, getSettings, getTask,
  goalsWithProgress, habitsWithStats, listAreas, listDocs, listGoals, listLogs, listMetrics, listTasks, overview, saveDoc, saveGoal,
  saveHabit, saveProject, saveReview, saveTask, setCheck, todayView, weekReview, weekStart,
} from "./data";
import { addDays } from "./dates";
import { pushAll } from "./push";
import { ASSIGNEES, GOAL_KINDS, GOAL_STATUSES, PRIORITIES, PROJECT_STATUSES, TASK_STATUSES, type Repeat } from "./types";

/**
 * Minimal MCP server (Streamable HTTP, JSON responses, no session) so Claude Code can read and update the planner.
 * Methods: initialize, ping, tools/list, tools/call. Notifications get 202.
 */
export const SUPPORTED_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INFO = { name: "sahla-planner", version: "0.4.0" };
const INSTRUCTIONS =
  "The owner's life planner, Sahla first. Everything belongs to an area (Sahla, Studies, Work, Sport & health, Personal). " +
  "Start with get_today or get_overview. Projects, areas, habits and goals can be referenced by id or name. Sahla work comes first, " +
  "and the owner sets a target share of weekly focus time for Sahla (see balance). " +
  "To plan a week: get_agenda, then create_task / update_task with due dates, keeping Sahla first. " +
  "For the Sunday review: get_week (previous week), discuss with the owner, then save_weekly_review. " +
  "When you finish work for the owner, update the task status and add a short log entry (author is set to claude). " +
  "A task can carry a reminder time (remind_at, HH:MM Algeria time): the owner's phone gets a notification on the due date at that time. " +
  "Only use send_notification when the owner asks for it or for something they must not miss. " +
  "Never delete anything; ask the owner to do deletions in the app.";

type Json = Record<string, unknown>;
type ToolDef = { name: string; description: string; inputSchema: Json; run: (a: Json) => Promise<unknown> };

const S = (description: string, extra: Json = {}) => ({ type: "string", description, ...extra });
const E = (list: readonly string[], description: string) => ({ type: "string", enum: [...list], description });
const obj = (properties: Json, required: string[] = []) => ({ type: "object", properties, required, additionalProperties: false });

async function projectId(ref: unknown): Promise<string | null | undefined> {
  if (ref === undefined) return undefined;
  if (ref === null || ref === "" || ref === "none") return null;
  const p = await findProject(String(ref));
  if (!p) throw new Error(`Project "${ref}" not found. Use list_projects to see names and ids.`);
  return p.id;
}

async function areaRef(ref: unknown): Promise<string | undefined> {
  if (ref === undefined || ref === null || ref === "" || ref === "all") return undefined;
  const a = await findArea(String(ref));
  if (!a) throw new Error(`Area "${ref}" not found. Use list_areas.`);
  return a.id;
}
const AREA = S("Area id or name: sahla, studies, work, sport, personal");
const DAY_NAMES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** repeat: "daily" | "weekly" | "monthly" | "none"; days: ["mon","wed"] or [1,3] (weekly only). */
function repeatFrom(freq: unknown, days: unknown): Repeat | null | undefined {
  if (freq === undefined && days === undefined) return undefined;
  if (freq === "none" || freq === "" || freq === null) return null;
  const list = Array.isArray(days)
    ? days.map((d) => (typeof d === "number" ? d : DAY_NAMES.indexOf(String(d).trim().toLowerCase().slice(0, 3)))).filter((d) => d >= 0 && d <= 6)
    : [];
  if (list.length) return { freq: "weekly", days: list };
  if (freq === "daily" || freq === "weekly" || freq === "monthly") return { freq };
  throw new Error("repeat must be daily, weekly, monthly or none");
}
async function habitRef(ref: unknown) {
  const h = await findHabit(typeof ref === "string" ? ref : "");
  if (!h) throw new Error(`Habit "${ref}" not found. Use list_habits.`);
  return h;
}
async function goalRef(ref: unknown) {
  const g = await findGoal(typeof ref === "string" ? ref : "");
  if (!g) throw new Error(`Goal "${ref}" not found. Use list_goals.`);
  return g;
}
async function weekFrom(ref: unknown): Promise<string> {
  const s = await getSettings();
  if (ref === undefined || ref === "" || ref === "previous") return ref === "previous" ? addDays(weekStart(s.weekStartsOn), -7) : defaultReviewStart(s.weekStartsOn);
  if (ref === "current") return weekStart(s.weekStartsOn);
  if (typeof ref === "string" && /^\d{4}-\d{2}-\d{2}$/.test(ref)) return weekStart(s.weekStartsOn, ref);
  throw new Error("week must be 'current', 'previous' or a date YYYY-MM-DD inside that week");
}
const REPEAT = E(["daily", "weekly", "monthly", "none"], "Make it recurring ('none' stops repeating)");
const REPEAT_DAYS = { type: "array", items: { type: "string" }, description: "Weekly on these days, e.g. [\"mon\",\"wed\",\"fri\"]" };

const TOOLS: ToolDef[] = [
  {
    name: "list_areas",
    description: "The owner's life areas (Sahla is always first).",
    inputSchema: obj({}),
    run: async () => listAreas(),
  },
  {
    name: "get_today",
    description: "Today across areas (or one area): tasks due/doing, habits with today's status, focus time balance vs the Sahla target.",
    inputSchema: obj({ area: AREA }),
    run: async (a) => {
      const v = await todayView((await areaRef(a.area)) ?? "all");
      return {
        today: v.today, relevant: v.relevant, doneToday: v.doneToday.map((x) => x.title), upcoming: v.upcoming,
        habits: v.habits.map((h) => ({ id: h.habit.id, name: h.habit.name, area: h.habit.areaId, doneToday: h.doneToday, streak: h.streak, week: `${h.weekCount}/${h.weekTarget}` })),
        balance: { totalMinutes: v.balance.total, sahlaShare: v.balance.sahlaShare, target: v.balance.target, below: v.balance.below,
          perArea: v.balance.perArea.map((p) => ({ area: p.area.name, minutes: p.minutes })) },
      };
    },
  },
  {
    name: "list_habits",
    description: "Habits with streaks and this week's progress.",
    inputSchema: obj({ area: AREA }),
    run: async (a) => (await habitsWithStats((await areaRef(a.area)) ?? "all")).map((h) => ({
      id: h.habit.id, name: h.habit.name, area: h.habit.areaId, frequency: h.habit.frequency, target: h.habit.target,
      doneToday: h.doneToday, streak: h.streak, best: h.best, week: `${h.weekCount}/${h.weekTarget}`,
    })),
  },
  {
    name: "list_goals",
    description: "Goals with progress, time passed and whether they're on track.",
    inputSchema: obj({ area: AREA }),
    run: async (a) => (await goalsWithProgress((await areaRef(a.area)) ?? "all")).map((g) => ({
      id: g.goal.id, title: g.goal.title, area: g.goal.areaId, status: g.goal.status, kind: g.goal.kind, value: g.value, target: g.target,
      percent: g.percent, timePercent: g.timePercent, onTrack: g.onTrack, daysLeft: g.daysLeft, endDate: g.goal.endDate,
    })),
  },
  {
    name: "get_overview",
    description: "Dashboard summary for all areas or one: counts, focus tasks, overdue/due soon, projects progress, habits, goals, time balance, recent log, latest metrics.",
    inputSchema: obj({ area: AREA }),
    run: async (a) => {
      const o = await overview((await areaRef(a.area)) ?? "all");
      return {
        today: o.today, counts: o.counts, focus: o.focus, overdue: o.overdue, dueSoon: o.dueSoon, streak: o.streak,
        perProject: o.perProject.map((p) => ({ id: p.project.id, name: p.project.name, area: p.project.areaId, percent: p.percent, open: p.open })),
        habitsToday: o.habitsToday, goals: o.goals.map((g) => ({ title: g.goal.title, percent: g.percent, onTrack: g.onTrack })),
        balance: { sahlaShare: o.balance.sahlaShare, target: o.balance.target, totalMinutes: o.balance.total },
        recentLogs: o.recentLogs, latestMetrics: o.latestMetrics.map((m) => ({ name: m.name, latest: m.latest, points: m.series.length })),
      };
    },
  },
  {
    name: "list_projects",
    description: "Projects (optionally of one area) with their status and task progress.",
    inputSchema: obj({ area: AREA }),
    run: async (a) => (await overview((await areaRef(a.area)) ?? "all")).perProject.map((p) => ({ ...p.project, total: p.total, done: p.done, percent: p.percent })),
  },
  {
    name: "save_project",
    description: "Create a project (no id) or update one (id or name in `project`).",
    inputSchema: obj({
      project: S("Existing project id or name, to update it. Omit to create."),
      name: S("Project name"),
      description: S("Short description"),
      status: E(PROJECT_STATUSES, "active | paused | done"),
      area: AREA,
    }),
    run: async (a) => {
      const id = a.project ? await projectId(a.project) : undefined;
      return saveProject({ id: id ?? undefined, name: a.name as string, description: a.description as string, status: a.status as never, areaId: await areaRef(a.area) });
    },
  },
  {
    name: "list_tasks",
    description: "Tasks, sorted by status, due date and priority. Filters are optional.",
    inputSchema: obj({
      project: S("Project id or name ('none' = tasks without project)"),
      status: E(TASK_STATUSES, "Only this status"),
      assignee: E(ASSIGNEES, "Only this assignee"),
      query: S("Text search in title and notes"),
      open_only: { type: "boolean", description: "Hide done tasks" },
      area: AREA,
    }),
    run: async (a) =>
      listTasks({
        area: await areaRef(a.area),
        projectId: a.project === "none" ? "none" : (await projectId(a.project)) ?? undefined,
        status: a.status as string,
        assignee: a.assignee as string,
        q: a.query as string,
        openOnly: Boolean(a.open_only),
      }),
  },
  {
    name: "get_task",
    description: "One task with its full notes.",
    inputSchema: obj({ id: S("Task id") }, ["id"]),
    run: async (a) => (await getTask(String(a.id))) ?? { error: "not found" },
  },
  {
    name: "create_task",
    description: "Add a task.",
    inputSchema: obj({
      title: S("What to do"),
      project: S("Project id or name"),
      status: E(TASK_STATUSES, "Default todo"),
      priority: E(PRIORITIES, "Default medium"),
      assignee: E(ASSIGNEES, "Who does it. Default owner"),
      due: S("Due date YYYY-MM-DD"),
      notes: S("Details (markdown)"),
      area: S("Area id or name (default: the project's area, else Sahla)"),
      repeat: REPEAT,
      repeat_days: REPEAT_DAYS,
      remind_at: S("Phone reminder time HH:MM (Algeria time) on the due date; without a due date: today, or tomorrow if passed"),
    }, ["title"]),
    run: async (a) =>
      saveTask({
        areaId: await areaRef(a.area), repeat: repeatFrom(a.repeat, a.repeat_days) ?? undefined,
        title: a.title as string, projectId: (await projectId(a.project)) ?? null, status: a.status as never,
        priority: a.priority as never, assignee: a.assignee as never, due: a.due as string, notes: a.notes as string,
        remindAt: (a.remind_at as string) || null,
      }),
  },
  {
    name: "update_task",
    description: "Change a task: status, title, notes, priority, assignee, due date or project. Only the fields you pass change.",
    inputSchema: obj({
      id: S("Task id"),
      title: S("New title"),
      status: E(TASK_STATUSES, "New status"),
      priority: E(PRIORITIES, "New priority"),
      assignee: E(ASSIGNEES, "New assignee"),
      due: S("New due date YYYY-MM-DD, or empty string to clear"),
      project: S("Move to project (id or name), or 'none'"),
      notes: S("Replace the notes (markdown)"),
      append_notes: S("Text to add at the end of the notes"),
      area: AREA,
      repeat: REPEAT,
      repeat_days: REPEAT_DAYS,
      remind_at: S("Phone reminder time HH:MM, or empty string to remove the reminder"),
    }, ["id"]),
    run: async (a) => {
      const prev = await getTask(String(a.id));
      if (!prev) throw new Error(`Task ${a.id} not found`);
      const notes = a.append_notes ? `${prev.notes}${prev.notes ? "\n\n" : ""}${a.append_notes}` : (a.notes as string | undefined);
      return saveTask({
        id: prev.id, title: a.title as string | undefined, status: a.status as never, priority: a.priority as never,
        assignee: a.assignee as never, due: a.due as string | undefined, projectId: await projectId(a.project), notes,
        areaId: await areaRef(a.area), repeat: repeatFrom(a.repeat, a.repeat_days),
        remindAt: a.remind_at === undefined ? undefined : (a.remind_at as string) || null,
      });
    },
  },
  {
    name: "list_docs",
    description: "Plans and notes (titles, ids, project, last update). Use get_doc for the content.",
    inputSchema: obj({ project: S("Project id or name"), area: AREA }),
    run: async (a) =>
      (await listDocs({ projectId: a.project ? (await projectId(a.project)) ?? undefined : undefined, area: await areaRef(a.area) })).map(({ body, ...d }) => ({ ...d, length: body.length })),
  },
  {
    name: "get_doc",
    description: "Full markdown content of one plan/note.",
    inputSchema: obj({ id: S("Doc id") }, ["id"]),
    run: async (a) => (await getDoc(String(a.id))) ?? { error: "not found" },
  },
  {
    name: "save_doc",
    description: "Create a plan/note (no id) or update one (with id). Body is markdown.",
    inputSchema: obj({ id: S("Doc id to update"), title: S("Title"), body: S("Markdown content"), project: S("Project id or name"), area: AREA }),
    run: async (a) =>
      saveDoc({ id: a.id as string | undefined, title: a.title as string | undefined, body: a.body as string | undefined, projectId: await projectId(a.project), areaId: await areaRef(a.area) }),
  },
  {
    name: "add_log",
    description: "Add an entry to the daily log (what happened, what was done). Author is recorded as claude.",
    inputSchema: obj({ text: S("What happened"), project: S("Project id or name"), date: S("YYYY-MM-DD, default today (Algeria)"), area: AREA }, ["text"]),
    run: async (a) => addLog({ text: a.text as string, date: a.date as string, projectId: (await projectId(a.project)) ?? null, author: "claude", area: await areaRef(a.area) }),
  },
  {
    name: "list_logs",
    description: "Recent daily log entries, newest first.",
    inputSchema: obj({ limit: { type: "number", description: "Max entries (default 30)" }, project: S("Project id or name"), area: AREA }),
    run: async (a) => listLogs({ limit: Number(a.limit) || 30, projectId: a.project ? (await projectId(a.project)) ?? undefined : undefined, area: await areaRef(a.area) }),
  },
  {
    name: "list_metrics",
    description: "Tracked numbers (ad spend, bot starts, sales, revenue…) by date. Filter by name.",
    inputSchema: obj({ name: S("Metric name, e.g. 'bot starts'"), area: AREA }),
    run: async (a) => listMetrics({ name: a.name as string | undefined, area: await areaRef(a.area) }),
  },
  {
    name: "add_metric",
    description: "Record a number for a date (e.g. name='ad spend $', value=5).",
    inputSchema: obj({ name: S("Metric name"), value: { type: "number", description: "The number" }, date: S("YYYY-MM-DD, default today"), note: S("Optional note"), area: AREA }, ["name", "value"]),
    run: async (a) => addMetric({ name: a.name as string, value: a.value, date: a.date as string, note: a.note as string, area: await areaRef(a.area) }),
  },
  // ---------------------------------------------------------- planning
  {
    name: "get_agenda",
    description: "Open tasks by due day for the coming days (default 7 from today), plus overdue and undated tasks and the habits. Use it to plan the week.",
    inputSchema: obj({ from: S("Start date YYYY-MM-DD (default today)"), days: { type: "number", description: "How many days (1–31, default 7)" }, area: AREA }),
    run: async (a) => agenda({ from: a.from as string | undefined, days: a.days === undefined ? undefined : Number(a.days), area: await areaRef(a.area) }),
  },
  {
    name: "get_week",
    description: "Numbers for a weekly review: tasks done and focus time per area, habit rate, Sahla share vs target, Sahla metrics, goals. Default: the week to review now.",
    inputSchema: obj({ week: S("'previous', 'current' or any date YYYY-MM-DD inside the week") }),
    run: async (a) => {
      const r = await weekReview(await weekFrom(a.week));
      return {
        start: r.n.start, end: r.n.end, title: r.title, summary: r.numbersMd,
        byArea: r.n.byArea.map((x) => ({ area: x.area.name, done: x.done, minutes: x.minutes })),
        done: r.n.done.map((t) => ({ title: t.title, area: t.areaId })),
        sahlaShare: r.sahlaShare, sahlaTarget: r.settings.sahlaTarget, habitRate: r.n.habitRate, sahlaMetrics: r.n.sahlaMetrics,
        goals: r.n.goals.map((g) => ({ title: g.goal.title, percent: g.percent, onTrack: g.onTrack })),
      };
    },
  },
  {
    name: "save_weekly_review",
    description: "Save the weekly review as a note (numbers are added automatically). next_week = top 3 per area; with create_tasks they become tasks due at the end of next week.",
    inputSchema: obj({
      week: S("'previous', 'current' or a date inside the week (default: the week to review now)"),
      wins: S("What went well"),
      blocks: S("What blocked the owner"),
      lessons: S("What to do differently"),
      next_week: { type: "object", additionalProperties: { type: "array", items: { type: "string" } }, description: "Area name -> up to 3 items, e.g. {\"sahla\": [\"Launch ad test\"], \"studies\": [\"Revise ch. 3\"]}" },
      create_tasks: { type: "boolean", description: "Also create the top-3 items as tasks (default false)" },
    }),
    run: async (a) => {
      const doc = await saveReview({
        start: await weekFrom(a.week), wins: a.wins as string, blocks: a.blocks as string, lessons: a.lessons as string,
        top: (a.next_week as Record<string, string[]>) ?? {}, createTasks: Boolean(a.create_tasks), author: "claude",
      });
      return { saved: true, docId: doc.id, title: doc.title };
    },
  },
  // ---------------------------------------------------------- habits
  {
    name: "save_habit",
    description: "Create a habit (no `habit`) or change one (id or name in `habit`). Weekly habits have a target of times per week.",
    inputSchema: obj({
      habit: S("Existing habit id or name, to update it"),
      name: S("Habit name, e.g. 'Gym' or 'Post on Sahla'"),
      area: AREA,
      frequency: E(["daily", "weekly"], "daily, or weekly with a target"),
      target: { type: "number", description: "Times per week (weekly habits, 1–7)" },
      archived: { type: "boolean", description: "Archive (hide) or restore the habit" },
    }),
    run: async (a) => {
      const prev = a.habit ? await habitRef(a.habit) : null;
      const h = await saveHabit({
        id: prev?.id, name: a.name as string | undefined, areaId: await areaRef(a.area), frequency: a.frequency as never,
        target: a.target as never, archived: a.archived as boolean | undefined,
      });
      return h;
    },
  },
  {
    name: "check_habit",
    description: "Mark a habit done (or not done) for a day. Safe to repeat. 'Sahla minimum' is automatic and can't be checked by hand.",
    inputSchema: obj({ habit: S("Habit id or name"), date: S("YYYY-MM-DD, default today"), done: { type: "boolean", description: "Default true" } }, ["habit"]),
    run: async (a) => {
      const h = await habitRef(a.habit);
      const done = await setCheck(h.id, a.date as string | undefined, a.done === undefined ? true : Boolean(a.done));
      return { habit: h.name, date: (a.date as string) || "today", done };
    },
  },
  // ---------------------------------------------------------- goals
  {
    name: "save_goal",
    description: "Create a goal (no `goal`) or change one (id or title in `goal`). kind: metric (follows a metric), tasks (a project's tasks) or manual (value set by hand).",
    inputSchema: obj({
      goal: S("Existing goal id or title, to update it"),
      title: S("e.g. '100 bot starts by March'"),
      why: S("Why it matters"),
      area: AREA,
      kind: E(GOAL_KINDS, "metric | tasks | manual"),
      target: { type: "number", description: "Target number (metric/manual)" },
      unit: S("Unit, e.g. 'buyers', 'km'"),
      metric: S("Metric name to follow (kind = metric)"),
      metric_mode: E(["sum", "latest"], "sum = add up values in the period, latest = last value"),
      project: S("Project id or name (kind = tasks)"),
      start_date: S("YYYY-MM-DD (default: start of this quarter)"),
      end_date: S("YYYY-MM-DD (default: end of this quarter)"),
      status: E(GOAL_STATUSES, "active | achieved | dropped"),
      value: { type: "number", description: "Current value (manual goals)" },
    }),
    run: async (a) => {
      const prev = a.goal ? await goalRef(a.goal) : null;
      return saveGoal({
        id: prev?.id, title: a.title as string | undefined, why: a.why as string | undefined, areaId: await areaRef(a.area), kind: a.kind as never,
        target: a.target as never, unit: a.unit as string | undefined, metricName: a.metric as string | undefined, metricMode: a.metric_mode as never,
        projectId: a.project === undefined ? undefined : (await projectId(a.project)) ?? null, startDate: a.start_date as string | undefined,
        endDate: a.end_date as string | undefined, status: a.status as never, manualValue: a.value as never,
      });
    },
  },
  // ---------------------------------------------------------- time
  {
    name: "log_focus",
    description: "Record focus time the owner spent (counts toward the weekly balance and the Sahla target).",
    inputSchema: obj({
      minutes: { type: "number", description: "Minutes (1–600)" },
      area: AREA,
      task: S("Task id (its area is used)"),
      label: S("What it was, e.g. 'Ad creatives'"),
      date: S("YYYY-MM-DD, default today"),
    }, ["minutes"]),
    run: async (a) => addSession({ minutes: a.minutes, area: await areaRef(a.area), taskId: (a.task as string) || null, label: a.label as string, date: a.date as string | undefined }),
  },
  // ---------------------------------------------------------- phone
  {
    name: "send_notification",
    description: "Send a notification to the owner's phone right now. Only when the owner asks, or for something they must not miss.",
    inputSchema: obj({ title: S("Short title (max 80 characters)"), body: S("The message (max 300 characters)") }, ["title"]),
    run: async (a) => {
      const r = await pushAll({ title: String(a.title ?? "").slice(0, 80), body: String(a.body ?? "").slice(0, 300), url: "/", tag: "claude" });
      return r.devices ? r : "No phone has notifications turned on yet (app > Notifications).";
    },
  },
];

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Json };

function ok(id: Rpc["id"], result: unknown) {
  return { jsonrpc: "2.0", id, result };
}
function err(id: Rpc["id"], code: number, message: string) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

/** Handles one JSON-RPC message. Returns null for notifications (no response). */
export async function handleRpc(msg: Rpc): Promise<Json | null> {
  if (!msg || typeof msg !== "object" || typeof msg.method !== "string") return err(msg?.id, -32600, "Invalid request");
  const isNotification = msg.id === undefined || msg.id === null;
  switch (msg.method) {
    case "initialize": {
      const asked = String(msg.params?.protocolVersion ?? "");
      return ok(msg.id, {
        protocolVersion: SUPPORTED_VERSIONS.includes(asked) ? asked : SUPPORTED_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return isNotification ? null : ok(msg.id, {});
    case "tools/list":
      return ok(msg.id, { tools: TOOLS.map(({ run: _run, ...t }) => t) });
    case "tools/call": {
      const name = String(msg.params?.name ?? "");
      const tool = TOOLS.find((t) => t.name === name);
      if (!tool) return err(msg.id, -32602, `Unknown tool: ${name}`);
      try {
        const result = await tool.run((msg.params?.arguments as Json) ?? {});
        return ok(msg.id, { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] });
      } catch (e) {
        return ok(msg.id, { content: [{ type: "text", text: `Error: ${(e as Error).message}` }], isError: true });
      }
    }
    default:
      if (isNotification) return null; // notifications/initialized, notifications/cancelled, …
      return err(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}
