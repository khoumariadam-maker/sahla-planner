"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, checkPassword, createSessionValue } from "@/lib/auth";
import { requireAuth } from "@/lib/session";
import {
  addLog, addMetric, deleteDoc, deleteLog, deleteMetric, deleteProject, deleteTask, listProjects, saveDoc, saveProject, saveTask,
} from "@/lib/data";
import { parseQuickAdd } from "@/lib/quickadd";
import { TASK_STATUSES, type TaskStatus } from "@/lib/types";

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

// ------------------------------------------------------------ auth
export async function loginAction(_: { error?: string } | undefined, fd: FormData) {
  const ok = await checkPassword(f(fd, "password") ?? "");
  if (!ok) {
    await new Promise((r) => setTimeout(r, 600));
    return { error: process.env.APP_PASSWORD ? "Wrong password" : "APP_PASSWORD is not set on the server" };
  }
  const s = await createSessionValue();
  cookies().set(SESSION_COOKIE, s.value, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: s.maxAge,
  });
  redirect("/");
}
export async function logoutAction() {
  cookies().delete(SESSION_COOKIE);
  redirect("/login");
}

// ------------------------------------------------------------ projects
export async function saveProjectAction(fd: FormData) {
  await requireAuth();
  const p = await saveProject({ id: f(fd, "id") || undefined, name: f(fd, "name"), description: f(fd, "description"), status: f(fd, "status") as never });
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
export async function saveTaskAction(fd: FormData) {
  await requireAuth();
  await saveTask({
    id: f(fd, "id") || undefined,
    title: f(fd, "title"),
    projectId: fd.has("projectId") ? f(fd, "projectId") || null : undefined,
    status: f(fd, "status") as never,
    priority: f(fd, "priority") as never,
    assignee: f(fd, "assignee") as never,
    due: fd.has("due") ? f(fd, "due") ?? "" : undefined,
    notes: fd.has("notes") ? f(fd, "notes") : undefined,
  });
  refresh();
  redirect(back(fd, "/tasks"));
}
export async function setTaskStatusAction(fd: FormData) {
  await requireAuth();
  await saveTask({ id: f(fd, "id")!, status: f(fd, "status") as never });
  refresh();
}
/** Smart quick-add (called from the client): "Film bot flow #store !high @claude tomorrow". */
export async function quickAddAction(text: string, defaults: { projectId?: string } = {}): Promise<{ ok: boolean; error?: string }> {
  await requireAuth();
  try {
    const p = parseQuickAdd(text, await listProjects());
    if (!p.title) return { ok: false, error: "Write what to do" };
    await saveTask({
      title: p.title, priority: p.priority, assignee: p.assignee, due: p.due ?? undefined,
      projectId: p.projectId ?? defaults.projectId ?? null,
    });
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
/** One-click complete / reopen (called from the client). */
export async function toggleDoneAction(id: string, done: boolean) {
  await requireAuth();
  await saveTask({ id, status: done ? "done" : "todo" });
  refresh();
}
/** Drag-and-drop on the board (called from the client). */
export async function moveTaskAction(id: string, status: TaskStatus) {
  await requireAuth();
  if (!(TASK_STATUSES as readonly string[]).includes(status)) return;
  await saveTask({ id, status });
  refresh();
}
/** Focus timer: log a finished session. */
export async function logFocusAction(text: string) {
  await requireAuth();
  await addLog({ text, author: "owner" });
  refresh();
}
export async function deleteTaskAction(fd: FormData) {
  await requireAuth();
  await deleteTask(f(fd, "id")!);
  refresh();
  redirect(back(fd, "/tasks"));
}

// ------------------------------------------------------------ docs
export async function saveDocAction(fd: FormData) {
  await requireAuth();
  const d = await saveDoc({ id: f(fd, "id") || undefined, title: f(fd, "title"), body: f(fd, "body") ?? "", projectId: f(fd, "projectId") || null });
  refresh();
  redirect(`/docs/${d.id}`);
}
export async function deleteDocAction(fd: FormData) {
  await requireAuth();
  await deleteDoc(f(fd, "id")!);
  refresh();
  redirect(back(fd, "/docs"));
}

// ------------------------------------------------------------ log
export async function addLogAction(fd: FormData) {
  await requireAuth();
  await addLog({ text: f(fd, "text"), date: f(fd, "date"), projectId: f(fd, "projectId") || null, author: "owner" });
  refresh();
  redirect(back(fd, "/log"));
}
export async function deleteLogAction(fd: FormData) {
  await requireAuth();
  await deleteLog(f(fd, "id")!);
  refresh();
}

// ------------------------------------------------------------ metrics
export async function addMetricAction(fd: FormData) {
  await requireAuth();
  await addMetric({ name: f(fd, "name"), value: f(fd, "value"), date: f(fd, "date"), note: f(fd, "note") });
  refresh();
  redirect(back(fd, "/metrics"));
}
export async function deleteMetricAction(fd: FormData) {
  await requireAuth();
  await deleteMetric(f(fd, "id")!);
  refresh();
}
