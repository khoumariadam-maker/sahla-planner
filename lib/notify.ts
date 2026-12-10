import { addDays, today } from "./dates";
import {
  getSettings, getTask, habitsWithStats, listAreas, listProjects, listTasks, nowHHMM, overview, saveSettings, saveTask, setCheck,
} from "./data";
import { store } from "./store";
import { cancelJob, dueJobs, listDevices, pushAll, signAction, type Payload, type PushResult } from "./push";
import { SAHLA, type Settings, type Task } from "./types";

/**
 * What the phone notifications say and when they go out.
 *   morning / evening / habits: once a day at the owner's times
 *   task reminders: tasks with a reminder time, on their due date
 *   timer: when a focus or break session ends (set by the app when the timer starts)
 * Exact times need the every-minute scheduler (/api/cron/tick). Without it, Vercel's daily crons
 * still send morning / evening / habits, somewhere inside their hour.
 */

export type Kind = "morning" | "evening" | "habits";
const KEYS: Record<Kind, { on: keyof Settings; at: keyof Settings; last: keyof Settings }> = {
  morning: { on: "ntMorning", at: "ntMorningAt", last: "ntLastMorning" },
  evening: { on: "ntEvening", at: "ntEveningAt", last: "ntLastEvening" },
  habits: { on: "ntHabits", at: "ntHabitsAt", last: "ntLastHabits" },
};
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
/** Minutes from "HH:MM" a to "HH:MM" b (same day). */
const minutesBetween = (a: string, b: string) => (Number(b.slice(0, 2)) * 60 + Number(b.slice(3))) - (Number(a.slice(0, 2)) * 60 + Number(a.slice(3)));

async function withSigs(p: Payload): Promise<Payload> {
  if (!p.actions?.length) return p;
  return { ...p, actions: await Promise.all(p.actions.map(async (a) => ({ ...a, sig: await signAction(a.action) }))) };
}

// ------------------------------------------------------------ messages
export async function morningPayload(): Promise<Payload> {
  const o = await overview("all");
  const open = [...o.focus.filter((t) => t.areaId === SAHLA), ...o.focus.filter((t) => t.areaId !== SAHLA)];
  const today = o.todayTasks.length, sahla = o.todayTasks.filter((t) => t.areaId === SAHLA).length;
  const parts = [
    today ? `${plural(today, "task")} today${sahla ? ` (${sahla} Sahla)` : ""}` : "Nothing due today",
    o.counts.overdue ? `${o.counts.overdue} overdue` : "",
    o.habitsToday.due ? `${plural(o.habitsToday.due, "habit")}` : "",
  ].filter(Boolean).join(" · ");
  const first = open[0] ? `\nStart with: ${cut(open[0].title, 80)}` : "\nPick one Sahla task to move forward.";
  return { title: `Good morning${o.settings.name ? `, ${o.settings.name}` : ""}`, body: parts + first, url: "/today", tag: "morning" };
}

export async function eveningPayload(): Promise<Payload> {
  const o = await overview("all");
  const still = o.todayTasks.length + o.counts.overdue;
  const parts = [
    `${o.doneToday} done today`,
    still ? `${still} still open` : "",
    o.habitsToday.due ? `habits ${o.habitsToday.done}/${o.habitsToday.due}` : "",
  ].filter(Boolean).join(" · ");
  return { title: "Evening check-in", body: `${parts}\nTap to write one line about your day.`, url: "/log", tag: "evening" };
}

/** null when every habit of the day is already ticked (no nudge needed). */
export async function habitsPayload(): Promise<Payload | null> {
  const t = today();
  const left = (await habitsWithStats("all")).filter((h) =>
    h.habit.kind === "manual" && !h.doneToday && (h.habit.frequency === "daily" || h.weekCount < h.weekTarget));
  if (!left.length) return null;
  const names = left.map((h) => h.habit.name);
  return withSigs({
    title: `${plural(left.length, "habit")} left today`,
    body: `${cut(names.slice(0, 4).join(", "), 120)}${names.length > 4 ? "…" : ""}\nTick ${left.length === 1 ? "it" : "them"} before you sleep.`,
    url: "/habits", tag: "habits",
    actions: left.slice(0, 2).map((h) => ({ action: `h:${h.habit.id}:${t}`, title: `✓ ${cut(h.habit.name, 18)}` })),
  });
}

export async function taskPayload(task: Task): Promise<Payload> {
  const [areas, projects] = await Promise.all([listAreas({ includeHidden: true }), listProjects()]);
  const area = areas.find((a) => a.id === task.areaId)?.name ?? "";
  const project = projects.find((p) => p.id === task.projectId)?.name;
  return withSigs({
    title: cut(task.title, 90),
    body: [`Reminder · ${task.remindAt}`, [area, project].filter(Boolean).join(" / ")].filter(Boolean).join(" · "),
    url: `/tasks/${task.id}`, tag: `task-${task.id}`,
    actions: [{ action: `d:${task.id}`, title: "✓ Done" }, { action: `z:${task.id}`, title: "Snooze 1h" }],
  });
}

export async function testPayload(): Promise<Payload> {
  const s = await getSettings();
  return { title: "Notifications are on", body: `This phone will get your planner notifications${s.ntMorning ? `. First one: the morning brief at ${s.ntMorningAt}` : ""}.`, url: "/notifications", tag: "test" };
}

const builders: Record<Kind, () => Promise<Payload | null>> = { morning: morningPayload, evening: eveningPayload, habits: habitsPayload };

// ------------------------------------------------------------ the schedule
export type Source = "tick" | Kind;

/** Called every minute by the external scheduler ("tick") and once a day by each Vercel cron (fallback). */
export async function runSchedule(source: Source) {
  const s = await getSettings();
  const t = today(), hm = nowHHMM(), nowMs = Date.now();
  const tickActive = !!s.ntLastTick && nowMs - Date.parse(s.ntLastTick) < 30 * 60_000;
  const out: Record<string, unknown> = { ok: true, source, at: `${t} ${hm}` };
  const stamp: Partial<Settings> = source === "tick" ? { ntLastTick: new Date(nowMs).toISOString() } : {};
  const send: { kind: Kind; payload: Payload | null }[] = [];

  for (const kind of ["morning", "evening", "habits"] as const) {
    const k = KEYS[kind];
    if (!s[k.on] || s[k.last] === t) continue;
    const at = String(s[k.at]);
    // with the scheduler: at the owner's time (up to 3 h late, e.g. after a restart); without it: whenever Vercel's cron runs
    const due = source === "tick" ? minutesBetween(at, hm) >= 0 && minutesBetween(at, hm) <= 180 : source === kind && !tickActive;
    if (!due) continue;
    (stamp as Record<string, string>)[k.last] = t; // stamp first, so two overlapping runs can't both send
    send.push({ kind, payload: await builders[kind]() });
  }
  if (Object.keys(stamp).length) await saveSettings(stamp);

  const hasDevices = (await listDevices()).length > 0;
  for (const x of send) out[x.kind] = x.payload && hasDevices ? await pushAll(x.payload) : x.payload ? "no phone registered" : "nothing to send";

  if (source === "tick") {
    out.reminders = s.ntTasks ? await sendReminders(t, hm, hasDevices) : "off";
    out.timer = await sendJobs(nowMs, s.ntTimer && hasDevices);
  }
  return out;
}

/** Task reminders whose time has come (on their due date). Older than 6 h: skipped, not sent late. */
async function sendReminders(t: string, hm: string, hasDevices: boolean) {
  const tasks = (await listTasks({ openOnly: true })).filter((x) => x.remindAt && x.due);
  const results: PushResult[] = [];
  for (const task of tasks) {
    const key = `${task.due} ${task.remindAt}`;
    if (task.reminded === key || `${t} ${hm}` < key) continue;
    const late = Date.now() - Date.parse(`${task.due}T${task.remindAt}:00+01:00`);
    await store().put("tasks", { ...task, reminded: key });
    if (late <= 6 * 3600_000 && hasDevices) results.push(await pushAll(await taskPayload(task)));
  }
  return { checked: tasks.length, sent: results.length };
}

/** Timed jobs (focus timer). A job more than 15 min late is dropped. */
async function sendJobs(nowMs: number, enabled: boolean) {
  let sent = 0;
  for (const j of await dueJobs(nowMs)) {
    await cancelJob(j.id);
    if (enabled && nowMs - Date.parse(j.at) <= 15 * 60_000) { await pushAll({ title: j.title, body: j.body, url: j.url, tag: "timer" }); sent++; }
  }
  return { sent };
}

// ------------------------------------------------------------ notification buttons
/** A tap on a button in a notification (already signature-checked). */
export async function runAction(action: string): Promise<string> {
  const [kind, id, date] = action.split(":");
  if (kind === "d") {
    const task = await getTask(id);
    if (!task) return "Task not found";
    if (task.status !== "done") await saveTask({ id, status: "done" });
    return "Done";
  }
  if (kind === "z") {
    const task = await getTask(id);
    if (!task) return "Task not found";
    const later = new Date(Date.now() + 3600_000 + 60 * 60_000).toISOString(); // Algeria time + 1 h
    await saveTask({ id, due: later.slice(0, 10), remindAt: later.slice(11, 16) });
    return `Snoozed to ${later.slice(11, 16)}`;
  }
  if (kind === "h") {
    const day = date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today() && date >= addDays(today(), -2) ? date : today();
    await setCheck(id, day, true);
    return "Habit ticked";
  }
  throw new Error("Unknown action");
}

export { timerText } from "./notify-text";
