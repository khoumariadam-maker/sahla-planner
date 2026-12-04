export const TASK_STATUSES = ["todo", "doing", "blocked", "done"] as const;
export const PRIORITIES = ["low", "medium", "high"] as const;
export const ASSIGNEES = ["owner", "claude", "codex", "antigravity", "dev"] as const;
export const PROJECT_STATUSES = ["active", "paused", "done"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Assignee = (typeof ASSIGNEES)[number];
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  projectId: string | null;
  title: string;
  notes: string;
  status: TaskStatus;
  priority: Priority;
  assignee: Assignee;
  due: string | null; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  doneAt: string | null;
}

export interface Doc {
  id: string;
  projectId: string | null;
  title: string;
  body: string; // markdown
  createdAt: string;
  updatedAt: string;
}

export interface LogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  text: string;
  projectId: string | null;
  author: Assignee;
  createdAt: string;
}

export interface Metric {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  value: number;
  note: string;
  createdAt: string;
}

export type Collections = {
  projects: Project;
  tasks: Task;
  docs: Doc;
  logs: LogEntry;
  metrics: Metric;
};
export type CollectionName = keyof Collections;

export const LABELS: Record<string, string> = {
  todo: "To do",
  doing: "Doing",
  blocked: "Blocked",
  done: "Done",
  low: "Low",
  medium: "Medium",
  high: "High",
  owner: "Me",
  claude: "Claude",
  codex: "Codex",
  antigravity: "Antigravity",
  dev: "Dev",
  active: "Active",
  paused: "Paused",
};
