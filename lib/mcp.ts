import {
  addLog, addMetric, findProject, getDoc, getTask, listDocs, listLogs, listMetrics, listProjects, listTasks,
  overview, saveDoc, saveProject, saveTask,
} from "./data";
import { ASSIGNEES, PRIORITIES, PROJECT_STATUSES, TASK_STATUSES } from "./types";

/**
 * Minimal MCP server (Streamable HTTP, JSON responses, no session) so Claude Code can read and update the planner.
 * Methods: initialize, ping, tools/list, tools/call. Notifications get 202.
 */
export const SUPPORTED_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INFO = { name: "sahla-planner", version: "0.1.0" };
const INSTRUCTIONS =
  "The owner's planner for Sahla (projects, tasks, plans/notes, daily log, metrics). " +
  "Start with get_overview. Projects can be referenced by id or exact name. " +
  "When you finish work for the owner, update the task status and add a short log entry (author is set to claude). " +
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

const TOOLS: ToolDef[] = [
  {
    name: "get_overview",
    description: "Dashboard summary: counts (open, doing, blocked, overdue, done this week), focus tasks, overdue and due-soon tasks, progress per project, recent log entries and latest metrics.",
    inputSchema: obj({}),
    run: async () => {
      const o = await overview();
      return {
        ...o,
        latestMetrics: o.latestMetrics.map((m) => ({ name: m.name, latest: m.latest, points: m.series.length })),
      };
    },
  },
  {
    name: "list_projects",
    description: "All projects with their status and task progress.",
    inputSchema: obj({}),
    run: async () => (await overview()).perProject.map((p) => ({ ...p.project, total: p.total, done: p.done, percent: p.percent })),
  },
  {
    name: "save_project",
    description: "Create a project (no id) or update one (id or name in `project`).",
    inputSchema: obj({
      project: S("Existing project id or name, to update it. Omit to create."),
      name: S("Project name"),
      description: S("Short description"),
      status: E(PROJECT_STATUSES, "active | paused | done"),
    }),
    run: async (a) => {
      const id = a.project ? await projectId(a.project) : undefined;
      return saveProject({ id: id ?? undefined, name: a.name as string, description: a.description as string, status: a.status as never });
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
    }),
    run: async (a) =>
      listTasks({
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
    }, ["title"]),
    run: async (a) =>
      saveTask({
        title: a.title as string, projectId: (await projectId(a.project)) ?? null, status: a.status as never,
        priority: a.priority as never, assignee: a.assignee as never, due: a.due as string, notes: a.notes as string,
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
    }, ["id"]),
    run: async (a) => {
      const prev = await getTask(String(a.id));
      if (!prev) throw new Error(`Task ${a.id} not found`);
      const notes = a.append_notes ? `${prev.notes}${prev.notes ? "\n\n" : ""}${a.append_notes}` : (a.notes as string | undefined);
      return saveTask({
        id: prev.id, title: a.title as string | undefined, status: a.status as never, priority: a.priority as never,
        assignee: a.assignee as never, due: a.due as string | undefined, projectId: await projectId(a.project), notes,
      });
    },
  },
  {
    name: "list_docs",
    description: "Plans and notes (titles, ids, project, last update). Use get_doc for the content.",
    inputSchema: obj({ project: S("Project id or name") }),
    run: async (a) =>
      (await listDocs(a.project ? await projectId(a.project) : undefined)).map(({ body, ...d }) => ({ ...d, length: body.length })),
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
    inputSchema: obj({ id: S("Doc id to update"), title: S("Title"), body: S("Markdown content"), project: S("Project id or name") }),
    run: async (a) =>
      saveDoc({ id: a.id as string | undefined, title: a.title as string | undefined, body: a.body as string | undefined, projectId: await projectId(a.project) }),
  },
  {
    name: "add_log",
    description: "Add an entry to the daily log (what happened, what was done). Author is recorded as claude.",
    inputSchema: obj({ text: S("What happened"), project: S("Project id or name"), date: S("YYYY-MM-DD, default today (Algeria)") }, ["text"]),
    run: async (a) => addLog({ text: a.text as string, date: a.date as string, projectId: (await projectId(a.project)) ?? null, author: "claude" }),
  },
  {
    name: "list_logs",
    description: "Recent daily log entries, newest first.",
    inputSchema: obj({ limit: { type: "number", description: "Max entries (default 30)" }, project: S("Project id or name") }),
    run: async (a) => listLogs({ limit: Number(a.limit) || 30, projectId: a.project ? (await projectId(a.project)) ?? undefined : undefined }),
  },
  {
    name: "list_metrics",
    description: "Tracked numbers (ad spend, bot starts, sales, revenue…) by date. Filter by name.",
    inputSchema: obj({ name: S("Metric name, e.g. 'bot starts'") }),
    run: async (a) => listMetrics(a.name as string | undefined),
  },
  {
    name: "add_metric",
    description: "Record a number for a date (e.g. name='ad spend $', value=5).",
    inputSchema: obj({ name: S("Metric name"), value: { type: "number", description: "The number" }, date: S("YYYY-MM-DD, default today"), note: S("Optional note") }, ["name", "value"]),
    run: async (a) => addMetric({ name: a.name as string, value: a.value, date: a.date as string, note: a.note as string }),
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
