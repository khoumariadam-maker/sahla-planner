"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, checkPassword, createSessionValue } from "@/lib/auth";
import { requireAuth } from "@/lib/session";
import { AREA_COOKIE } from "@/lib/current-area";
import {
  addDays, addLog, addMetric, addSession, deleteDoc, deleteGoal, deleteHabit, deleteLog, deleteMetric, deleteProject, deleteTask,
  getSettings, listAreas, listGoals, listProjects, moveArea, saveArea, saveDoc, saveGoal, saveHabit, saveProject, saveReview, saveSettings, saveTask,
  toggleCheck,
} from "@/lib/data";
import { parseQuickAdd } from "@/lib/quickadd";
import { connectBot, disconnectBot, sendBrief, type SendResult } from "@/lib/telegram";
import { SAHLA, TASK_STATUSES, type Repeat, type TaskStatus } from "@/lib/types";

const f = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : undefined;
};
const back = (fd: FormData, fallback = "/") => {
  const to = f(fd, "redirect");
  return to && to.startsWith("/") && !to.startsWith("//") ? to : fallback;
};
function refresh() {
  revalidatePath("/", "layout");
}
/** Area for new items: the form's choice, else the area picked in the sidebar, else Sahla. */
function areaFrom(fd?: FormData): string {
  const v = fd ? f(fd, "areaId") : undefined;
  if (v && v !== "all") return v;
  const c = cookies().get(AREA_COOKIE)?.value;
  return c && c !== "all" ? c : SAHLA;
}

// ------------------------------------------------------------ auth & area
export async function loginAction(_: { error?: string } | undefined, fd: FormData) {
  const ok = await checkPassword(f(fd, "password") ?? "");
  if (!ok) {
    await new Promise((r) => setTimeout(r, 600));
    return { error: process.env.APP_PASSWORD ? "Wrong password" : "APP_PASSWORD is not set on the server" };
  }
  const s = await createSessionValue();
  cookies().set(SESSION_COOKIE, s.value, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: s.maxAge });
  redirect("/");
}
export async function logoutAction() {
  cookies().delete(SESSION_COOKIE);
  redirect("/login");
}
export async function setAreaAction(id: string) {
  await requireAuth();
  const ok = id === "all" || (await listAreas()).some((a) => a.id === id);
  cookies().set(AREA_COOKIE, ok ? id : "all", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 365 * 24 * 3600, secure: process.env.NODE_ENV === "production" });
  refresh();
}

// ------------------------------------------------------------ projects
export async function saveProjectAction(fd: FormData) {
  await requireAuth();
  const id = f(fd, "id") || undefined;
  const p = await saveProject({ id, name: f(fd, "name"), description: f(fd, "description"), status: f(fd, "status") as never, areaId: id ? f(fd, "areaId") : areaFrom(fd) });
  refresh();
  redirect(f(fd, "redirect") ? back(fd) : `/projects/${p.id}`);
}
export async function deleteProjectAction(fd: FormData) {
  await requireAuth();
  await deleteProject(f(fd, "id")!);
  refresh();
  redirect("/projects");
}

// ------------------------------------------------------------ tasks
function repeatFrom(fd: FormData): Repeat | null | undefined {
  if (!fd.has("repeatFreq")) return undefined;
  const freq = f(fd, "repeatFreq");
  if (!freq || freq === "none") return null;
  const days = fd.getAll("repeatDays").map(Number).filter((d) => d >= 0 && d <= 6);
  return { freq: freq as Repeat["freq"], ...(freq === "weekly" && days.length ? { days } : {}) };
}
export async function saveTaskAction(fd: FormData) {
  await requireAuth();
  await saveTask({
    id: f(fd, "id") || undefined,
    title: f(fd, "title"),
    projectId: fd.has("projectId") ? f(fd, "projectId") || null : undefined,
    areaId: fd.has("areaId") ? f(fd, "areaId") : undefined,
    status: f(fd, "status") as never,
    priority: f(fd, "priority") as never,
    assignee: f(fd, "assignee") as never,
    due: fd.has("due") ? f(fd, "due") ?? "" : undefined,
    notes: fd.has("notes") ? f(fd, "notes") : undefined,
    repeat: repeatFrom(fd),
  });
  refresh();
  redirect(back(fd, "/tasks"));
}
export async function setTaskStatusAction(fd: FormData) {
  await requireAuth();
  await saveTask({ id: f(fd, "id")!, status: f(fd, "status") as never });
  refresh();
}
export async function deleteTaskAction(fd: FormData) {
  await requireAuth();
  await deleteTask(f(fd, "id")!);
  refresh();
  redirect(back(fd, "/tasks"));
}
/** Smart quick-add (called from the client). */
export async function quickAddAction(text: string, defaults: { projectId?: string; areaId?: string } = {}): Promise<{ ok: boolean; error?: string }> {
  await requireAuth();
  try {
    const p = parseQuickAdd(text, await listProjects(), await listAreas());
    if (!p.title) return { ok: false, error: "Write what to do" };
    await saveTask({
      title: p.title, priority: p.priority, assignee: p.assignee, due: p.due ?? undefined, repeat: p.repeat ?? null,
      projectId: p.projectId ?? defaults.projectId ?? null,
      areaId: p.areaId ?? (defaults.areaId && defaults.areaId !== "all" ? defaults.areaId : areaFrom()),
    });
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
export async function toggleDoneAction(id: string, done: boolean) {
  await requireAuth();
  await saveTask({ id, status: done ? "done" : "todo" });
  refresh();
}
export async function moveTaskAction(id: string, status: TaskStatus) {
  await requireAuth();
  if (!(TASK_STATUSES as readonly string[]).includes(status)) return;
  await saveTask({ id, status });
  refresh();
}

// ------------------------------------------------------------ docs
export async function saveDocAction(fd: FormData) {
  await requireAuth();
  const d = await saveDoc({ id: f(fd, "id") || undefined, title: f(fd, "title"), body: f(fd, "body") ?? "", projectId: f(fd, "projectId") || null, areaId: areaFrom(fd) });
  refresh();
  redirect(`/docs/${d.id}`);
}
export async function deleteDocAction(fd: FormData) {
  await requireAuth();
  await deleteDoc(f(fd, "id")!);
  refresh();
  redirect(back(fd, "/docs"));
}

// ------------------------------------------------------------ log & metrics
export async function addLogAction(fd: FormData) {
  await requireAuth();
  await addLog({ text: f(fd, "text"), date: f(fd, "date"), projectId: f(fd, "projectId") || null, author: "owner", area: areaFrom(fd) });
  refresh();
  redirect(back(fd, "/log"));
}
export async function deleteLogAction(fd: FormData) {
  await requireAuth();
  await deleteLog(f(fd, "id")!);
  refresh();
}
export async function addMetricAction(fd: FormData) {
  await requireAuth();
  await addMetric({ name: f(fd, "name"), value: f(fd, "value"), date: f(fd, "date"), note: f(fd, "note"), area: f(fd, "areaId") || undefined });
  refresh();
  redirect(back(fd, "/metrics"));
}
export async function deleteMetricAction(fd: FormData) {
  await requireAuth();
  await deleteMetric(f(fd, "id")!);
  refresh();
}

// ------------------------------------------------------------ focus sessions
export async function saveSessionAction(input: { areaId?: string; taskId?: string | null; label?: string; minutes: number; log?: boolean }) {
  await requireAuth();
  const s = await addSession({ area: input.areaId, taskId: input.taskId, label: input.label, minutes: input.minutes });
  if (input.log) await addLog({ text: `Focus ${input.minutes} min${s.label ? `: ${s.label}` : ""}`, area: s.areaId, author: "owner" });
  refresh();
  return { ok: true };
}

// ------------------------------------------------------------ habits
export async function saveHabitAction(fd: FormData) {
  await requireAuth();
  await saveHabit({
    id: f(fd, "id") || undefined, name: f(fd, "name"), icon: f(fd, "icon"), areaId: areaFrom(fd),
    frequency: f(fd, "frequency") as never, target: f(fd, "target") as never,
  });
  refresh();
  redirect(back(fd, "/habits"));
}
export async function toggleCheckAction(habitId: string, date?: string): Promise<{ ok: boolean; checked?: boolean; error?: string }> {
  await requireAuth();
  try {
    const checked = await toggleCheck(habitId, date);
    refresh();
    return { ok: true, checked };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
export async function archiveHabitAction(fd: FormData) {
  await requireAuth();
  await saveHabit({ id: f(fd, "id"), archived: f(fd, "archived") === "1" });
  refresh();
}
export async function deleteHabitAction(fd: FormData) {
  await requireAuth();
  await deleteHabit(f(fd, "id")!);
  refresh();
  redirect("/habits");
}

// ------------------------------------------------------------ goals
export async function saveGoalAction(fd: FormData) {
  await requireAuth();
  await saveGoal({
    id: f(fd, "id") || undefined, title: f(fd, "title"), why: f(fd, "why"), kind: f(fd, "kind") as never, areaId: areaFrom(fd),
    startDate: f(fd, "startDate"), endDate: f(fd, "endDate"), target: f(fd, "target") as never, unit: f(fd, "unit"),
    metricName: f(fd, "metricName"), metricMode: f(fd, "metricMode") as never, projectId: f(fd, "projectId") || null,
    manualValue: fd.has("manualValue") ? (f(fd, "manualValue") as never) : undefined,
  });
  refresh();
  redirect(back(fd, "/goals"));
}
export async function bumpGoalAction(id: string, delta: number) {
  await requireAuth();
  const g = (await listGoals()).find((x) => x.id === id);
  if (!g || g.kind !== "manual") return;
  await saveGoal({ id, manualValue: Math.max(0, Math.round((g.manualValue + delta) * 100) / 100) });
  refresh();
}
export async function setGoalStatusAction(fd: FormData) {
  await requireAuth();
  await saveGoal({ id: f(fd, "id"), status: f(fd, "status") as never });
  refresh();
}
export async function deleteGoalAction(fd: FormData) {
  await requireAuth();
  await deleteGoal(f(fd, "id")!);
  refresh();
  redirect("/goals");
}

// ------------------------------------------------------------ settings & areas
export async function saveSettingsAction(fd: FormData) {
  await requireAuth();
  await saveSettings({
    name: f(fd, "name"), sahlaTarget: f(fd, "sahlaTarget") as never, focusMinutes: f(fd, "focusMinutes") as never,
    breakMinutes: f(fd, "breakMinutes") as never, weekStartsOn: f(fd, "weekStartsOn") as never,
  });
  refresh();
  redirect("/settings?saved=1");
}
export async function saveAreaAction(fd: FormData) {
  await requireAuth();
  await saveArea({ id: f(fd, "id") || undefined, name: f(fd, "name"), icon: f(fd, "icon"), color: f(fd, "color"), hidden: f(fd, "hidden") === "1" });
  refresh();
  redirect("/settings");
}
export async function moveAreaAction(id: string, dir: -1 | 1) {
  await requireAuth();
  await moveArea(id, dir);
  refresh();
}

// ------------------------------------------------------------ weekly review
export async function saveReviewAction(fd: FormData) {
  await requireAuth();
  const areas = await listAreas();
  const top: Record<string, string[]> = {};
  for (const a of areas) top[a.id] = [1, 2, 3].map((i) => (f(fd, `top_${a.id}_${i}`) ?? "").trim()).filter(Boolean);
  const doc = await saveReview({
    start: f(fd, "start") ?? "", wins: f(fd, "wins"), blocks: f(fd, "blocks"), lessons: f(fd, "lessons"),
    top, createTasks: f(fd, "createTasks") === "1", author: "owner",
  });
  refresh();
  redirect(`/docs/${doc.id}`);
}

// ------------------------------------------------------------ telegram
/** Public https address of the app. On Vercel the production domain wins (preview URLs are password-protected). */
function appUrl(): string {
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (prod) return `https://${prod.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  const h = headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
export async function connectTelegramAction(): Promise<{ ok: boolean; link?: string; bot?: string; code?: string; error?: string }> {
  await requireAuth();
  const url = appUrl();
  if (!url.startsWith("https://") && !process.env.TELEGRAM_API_BASE) {
    return { ok: false, error: "Telegram needs a public https address. Open the planner from your Vercel link and connect from there." };
  }
  try {
    const r = await connectBot(url);
    return { ok: true, ...r };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
export async function telegramStatusAction(): Promise<{ linked: boolean; user: string }> {
  await requireAuth();
  const s = await getSettings();
  return { linked: !!s.tgChatId, user: s.tgUser };
}
export async function disconnectTelegramAction() {
  await requireAuth();
  await disconnectBot();
  revalidatePath("/telegram");
}
export async function setBriefAction(kind: "morning" | "evening", on: boolean) {
  await requireAuth();
  await saveSettings(kind === "morning" ? { tgMorning: on } : { tgEvening: on });
  revalidatePath("/telegram");
}
export async function sendBriefNowAction(kind: "morning" | "evening"): Promise<SendResult> {
  await requireAuth();
  return sendBrief(kind === "evening" ? "evening" : "morning");
}
