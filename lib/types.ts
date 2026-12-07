export const TASK_STATUSES = ["todo", "doing", "blocked", "done"] as const;
export const PRIORITIES = ["low", "medium", "high"] as const;
export const ASSIGNEES = ["owner", "claude", "codex", "antigravity", "dev"] as const;
export const PROJECT_STATUSES = ["active", "paused", "done"] as const;
export const GOAL_KINDS = ["metric", "tasks", "manual"] as const;
export const GOAL_STATUSES = ["active", "achieved", "dropped"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Assignee = (typeof ASSIGNEES)[number];
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export type GoalKind = (typeof GOAL_KINDS)[number];
export type GoalStatus = (typeof GOAL_STATUSES)[number];

/** A part of life: Sahla, Studies, Work, Sport & health, Personal… */
export interface Area {
  id: string;
  name: string;
  icon: string; // key of AREA_ICONS
  color: string; // hex
  order: number;
  hidden: boolean;
  createdAt: string;
}

export interface Project {
  id: string;
  areaId: string;
  name: string;
  description: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Repeat {
  freq: "daily" | "weekly" | "monthly";
  days?: number[]; // weekly: 0 = Sunday … 6 = Saturday
}

export interface Task {
  id: string;
  areaId: string;
  projectId: string | null;
  title: string;
  notes: string;
  status: TaskStatus;
  priority: Priority;
  assignee: Assignee;
  due: string | null; // YYYY-MM-DD
  repeat: Repeat | null;
  seriesId: string | null;
  createdAt: string;
  updatedAt: string;
  doneAt: string | null;
}

export interface Doc {
  id: string;
  areaId: string;
  projectId: string | null;
  title: string;
  body: string; // markdown
  createdAt: string;
  updatedAt: string;
}

export interface LogEntry {
  id: string;
  areaId: string;
  date: string; // YYYY-MM-DD
  text: string;
  projectId: string | null;
  author: Assignee;
  createdAt: string;
}

export interface Metric {
  id: string;
  areaId: string;
  date: string; // YYYY-MM-DD
  name: string;
  value: number;
  note: string;
  createdAt: string;
}

export interface Habit {
  id: string;
  areaId: string;
  name: string;
  icon: string;
  frequency: "daily" | "weekly";
  target: number; // times per week (weekly); 1 for daily
  kind: "manual" | "sahla-task"; // sahla-task = checked automatically when a Sahla task is done that day
  order: number;
  archived: boolean;
  createdAt: string;
}

export interface HabitCheck {
  id: string; // `${habitId}_${date}`
  habitId: string;
  date: string;
  createdAt: string;
}

export interface Goal {
  id: string;
  areaId: string;
  title: string;
  why: string;
  kind: GoalKind;
  startDate: string;
  endDate: string;
  target: number;
  unit: string;
  metricName: string; // kind = metric
  metricMode: "sum" | "latest";
  projectId: string | null; // kind = tasks
  manualValue: number; // kind = manual
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

/** A finished focus-timer session (time spent per area). */
export interface Session {
  id: string;
  areaId: string;
  taskId: string | null;
  label: string;
  minutes: number;
  date: string;
  createdAt: string;
}

export interface Settings {
  id: "main";
  name: string;
  sahlaTarget: number; // % of weekly focus time
  focusMinutes: number;
  breakMinutes: number;
  weekStartsOn: number; // 0 = Sunday (Algeria), 1 = Monday, 6 = Saturday
  habitsSeeded: boolean;
  // Telegram bot (Phase 4)
  tgChatId: string; // "" = not connected
  tgUser: string; // first name of the connected Telegram user
  tgBot: string; // bot username (cached from getMe)
  tgAppUrl: string; // https://… of the app, saved when connecting (links in messages)
  tgLinkCode: string; // one-time code for /start <code>
  tgLinkExpires: string; // ISO
  tgMorning: boolean;
  tgEvening: boolean;
  tgLastMorning: string; // YYYY-MM-DD of the last scheduled morning brief
  tgLastEvening: string;
  updatedAt: string;
}

export const TG_FIELDS = [
  "tgChatId", "tgUser", "tgBot", "tgAppUrl", "tgLinkCode", "tgLinkExpires", "tgMorning", "tgEvening", "tgLastMorning", "tgLastEvening",
] as const;

export type Collections = {
  areas: Area;
  projects: Project;
  tasks: Task;
  docs: Doc;
  logs: LogEntry;
  metrics: Metric;
  habits: Habit;
  checks: HabitCheck;
  goals: Goal;
  sessions: Session;
  settings: Settings;
};
export type CollectionName = keyof Collections;

export const SAHLA = "sahla";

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
  achieved: "Achieved",
  dropped: "Dropped",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  metric: "From a metric",
  tasks: "From a project's tasks",
  manual: "Update by hand",
};

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
