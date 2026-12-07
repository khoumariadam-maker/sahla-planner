import { createHash, randomBytes } from "node:crypto";
import { safeEqual } from "./auth";
import { addDays, daysBetween, fmtDay, localDay, minutesLabel, today, weekStart } from "./dates";
import {
  addLog, addMetric, deleteLog, deleteMetric, deleteTask, findArea, getSettings, getTask, goalsWithProgress, listAreas, listMetrics,
  listProjects, listSessions, listTasks, repeatLabel, saveSettings, saveTask, todayView, toggleCheck,
} from "./data";
import { parseQuickAdd } from "./quickadd";
import { SAHLA, type Area, type Settings, type Task } from "./types";

/**
 * Private Telegram bot for the owner: morning brief, evening check-in (sent by Vercel Cron),
 * buttons to tick tasks/habits, and quick capture (any text = a task, /log, /metric).
 * Only the chat linked from the app (Settings > Telegram, one-time /start code) is answered.
 */

// ------------------------------------------------------------ API
export function botToken(): string | null {
  const t = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim();
  return /^\d{5,}:[A-Za-z0-9_-]{30,}$/.test(t) ? t : null;
}
export function cronReady(): boolean {
  return (process.env.CRON_SECRET ?? "").length >= 16;
}
// TELEGRAM_API_BASE only exists for local tests against a fake Telegram server.
const apiBase = () => (process.env.TELEGRAM_API_BASE || "https://api.telegram.org").replace(/\/$/, "");

/** Secret Telegram sends back in X-Telegram-Bot-Api-Secret-Token (derived, so there's no extra env var). */
export function webhookSecret(): string {
  return createHash("sha256").update(`sahla-planner:webhook:${botToken() ?? ""}:${process.env.AUTH_SECRET ?? ""}`).digest("hex");
}

export async function tg<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  const token = botToken();
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  const res = await fetch(`${apiBase()}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => ({ ok: false, description: `HTTP ${res.status}` }))) as { ok: boolean; result?: T; description?: string };
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description ?? res.status}`);
  return data.result as T;
}

// ------------------------------------------------------------ formatting
export type Btn = { text: string; callback_data?: string; url?: string };
export interface Brief { kind: "morning" | "evening"; text: string; keyboard: Btn[][] }

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const fmtNum = (v: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(v);
const longDay = (d: string) => fmtDay(d, { weekday: "long", day: "numeric", month: "long" });

const EMOJI: Record<string, string> = {
  store: "🛒", bag: "🛍", study: "🎓", book: "📚", brain: "🧠", work: "💼", sport: "🏋️", health: "🩺", heart: "❤️", home: "🏠",
  user: "🙂", wallet: "💰", moon: "🌙", sun: "☀️", music: "🎵", travel: "✈️", coffee: "☕", star: "⭐", zap: "⚡", target: "🎯",
  trophy: "🏆", activity: "📈", sparkles: "✨",
};
const emoji = (a: Area) => (a.id === SAHLA ? "🔴" : EMOJI[a.icon] ?? "▫️");

/** Telegram allows 4096 characters; lines are self-contained, so cutting at a line break keeps the HTML valid. */
function clip(text: string): string {
  if (text.length <= 4000) return text;
  return text.slice(0, text.lastIndexOf("\n", 3980)) + "\n…";
}
function appLink(s: Settings, path: string): string | null {
  return s.tgAppUrl.startsWith("https://") ? `${s.tgAppUrl}${path}` : null;
}
function taskLine(t: Task, day: string): string {
  const bits: string[] = [];
  if (t.status === "doing") bits.push("in progress");
  if (t.status === "blocked") bits.push("blocked");
  if (t.due && t.due < day) bits.push(`${daysBetween(t.due, day)}d late`);
  const title = esc(cut(t.title, 70));
  return `• ${t.priority === "high" ? `<b>${title}</b>` : title}${bits.length ? ` <i>· ${bits.join(" · ")}</i>` : ""}`;
}
const metricDay = (d: string) => (d === today() ? "today" : d === addDays(today(), -1) ? "yesterday" : fmtDay(d, { day: "numeric", month: "short" }));

// ------------------------------------------------------------ morning brief
export async function morningBrief(): Promise<Brief> {
  const s = await getSettings();
  const [v, goals, metrics] = await Promise.all([todayView("all"), goalsWithProgress("all"), listMetrics({ area: SAHLA })]);
  const t = v.today;
  const L: string[] = [`☀️ <b>Good morning${s.name ? `, ${esc(s.name)}` : ""}</b>`, `<i>${longDay(t)}</i>`];
  if (v.doneToday.length) L.push(`✅ ${v.doneToday.length} done so far today`);

  const sahla = v.relevant.filter((x) => x.areaId === SAHLA);
  L.push("", "🔴 <b>Sahla first</b>");
  if (sahla.length) {
    sahla.slice(0, 6).forEach((x) => L.push(taskLine(x, t)));
    if (sahla.length > 6) L.push(`<i>…and ${sahla.length - 6} more</i>`);
  } else L.push("• <i>Nothing due. Pick one Sahla task and move it forward today.</i>");

  const others: Task[] = [];
  for (const a of v.areas.filter((x) => x.id !== SAHLA)) {
    const list = v.relevant.filter((x) => x.areaId === a.id);
    if (!list.length) continue;
    others.push(...list);
    L.push("", `${emoji(a)} <b>${esc(a.name)}</b>`);
    list.slice(0, 4).forEach((x) => L.push(taskLine(x, t)));
    if (list.length > 4) L.push(`<i>…and ${list.length - 4} more</i>`);
  }

  const habits = v.habits.filter((h) => h.habit.frequency === "daily" || h.weekCount < h.weekTarget || h.doneToday);
  if (habits.length) {
    L.push("", `🔁 <b>Habits today</b> ${habits.filter((h) => h.doneToday).length}/${habits.length}`);
    for (const h of habits) {
      const extra = h.habit.frequency === "weekly" ? ` <i>(${h.weekCount}/${h.weekTarget} this week)</i>` : h.streak > 1 ? ` <i>🔥 ${h.streak}</i>` : "";
      L.push(`${h.doneToday ? "✅" : "⬜"} ${esc(h.habit.name)}${extra}`);
    }
  }

  const latest = Array.from(new Set(metrics.map((m) => m.name)))
    .map((name) => metrics.filter((m) => m.name === name).at(-1)!)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4);
  if (latest.length) {
    L.push("", "📈 <b>Sahla numbers</b>");
    latest.forEach((m) => L.push(`${esc(m.name)}: <b>${fmtNum(m.value)}</b> <i>(${metricDay(m.date)})</i>`));
  }

  const b = v.balance;
  L.push("", b.total
    ? `⏱ <b>This week</b>: ${minutesLabel(b.total)} focus · Sahla ${b.sahlaShare}% (target ${b.target}%) ${b.below ? "⚠️" : "✅"}`
    : "⏱ <i>No focus time this week yet. Start with a Sahla session.</i>");

  const behind = goals.filter((g) => g.goal.status === "active" && !g.onTrack).slice(0, 3);
  if (behind.length) {
    L.push("", "🎯 <b>Goals behind pace</b>");
    behind.forEach((g) => L.push(`• ${esc(cut(g.goal.title, 60))}: ${g.percent}% <i>(should be ~${g.timePercent}%)</i>`));
  }
  if (v.upcoming.length) L.push("", `📅 Next 3 days: ${v.upcoming.length} more task${v.upcoming.length > 1 ? "s" : ""} due`);

  const keyboard: Btn[][] = [...sahla, ...others].slice(0, 6).map((x) => [{ text: `✓ ${cut(x.title, 34)}`, callback_data: `m:d:${x.id}` }]);
  const url = appLink(s, "/today");
  if (url) keyboard.push([{ text: "Open Today ↗", url }]);
  return { kind: "morning", text: clip(L.join("\n")), keyboard };
}

// ------------------------------------------------------------ evening check-in
export const EVENING_TITLE = "Evening check-in";

export async function eveningCheckin(): Promise<Brief> {
  const s = await getSettings();
  const t = today();
  const [v, sessions, open] = await Promise.all([todayView("all"), listSessions(t, t), listTasks({ openOnly: true })]);
  const L: string[] = [`🌙 <b>${EVENING_TITLE}</b>`, `<i>${longDay(t)}</i>`, ""];

  const sahlaDone = v.doneToday.filter((x) => x.areaId === SAHLA).length;
  if (v.doneToday.length) {
    L.push(`✅ <b>Done today: ${v.doneToday.length}</b>${sahlaDone ? ` (Sahla ${sahlaDone})` : ""}`);
    v.doneToday.slice(0, 5).forEach((x) => L.push(`• ${esc(cut(x.title, 60))}`));
    if (v.doneToday.length > 5) L.push(`<i>…and ${v.doneToday.length - 5} more</i>`);
  } else L.push("✅ <i>Nothing ticked off today yet.</i>");

  const sahlaMin = v.habits.find((h) => h.habit.kind === "sahla-task");
  if (sahlaMin) {
    L.push("", sahlaMin.doneToday
      ? `🔴 Sahla minimum: <b>done</b>${sahlaMin.streak > 1 ? ` · 🔥 ${sahlaMin.streak} days` : ""}`
      : "🔴 Sahla minimum: <b>not yet</b>. One small Sahla task before bed?");
  }

  const habits = v.habits.filter((h) => h.habit.kind === "manual" && (h.habit.frequency === "daily" || h.weekCount < h.weekTarget || h.doneToday));
  if (habits.length) L.push("", `🔁 <b>Habits</b> ${habits.filter((h) => h.doneToday).length}/${habits.length}: tap to tick`);

  const total = sessions.reduce((a, x) => a + x.minutes, 0);
  const sahlaMin2 = sessions.filter((x) => x.areaId === SAHLA).reduce((a, x) => a + x.minutes, 0);
  L.push("", total ? `⏱ Focus today: <b>${minutesLabel(total)}</b> (Sahla ${Math.round((sahlaMin2 / total) * 100)}%)` : "⏱ <i>No focus sessions today.</i>");

  if (v.relevant.length) L.push(`⏭ Still open from today: ${v.relevant.length} (back in tomorrow's brief)`);
  const tomorrow = open.filter((x) => x.due === addDays(t, 1)).sort((a, b) => (a.areaId === SAHLA ? -1 : b.areaId === SAHLA ? 1 : 0));
  if (tomorrow.length) L.push(`📅 Tomorrow: ${tomorrow.length} due · first: ${esc(cut(tomorrow[0].title, 50))}`);

  const reviewDay = t === weekStart(s.weekStartsOn);
  if (reviewDay) L.push("", "🗓 <b>It's review day.</b> 10 minutes to close last week and pick next week's top 3.");
  L.push("", "📝 <i>Reply to this message with a line about your day and I'll save it to your log.</i>");

  const keyboard: Btn[][] = [];
  for (let i = 0; i < habits.length; i += 2) {
    keyboard.push(habits.slice(i, i + 2).map((h) => ({ text: `${h.doneToday ? "✅" : "⬜"} ${cut(h.habit.name, 22)}`, callback_data: `e:h:${h.habit.id}` })));
  }
  const review = appLink(s, "/review");
  if (reviewDay && review) keyboard.push([{ text: "Open weekly review ↗", url: review }]);
  const url = appLink(s, "/today");
  if (url) keyboard.push([{ text: "Open planner ↗", url }]);
  return { kind: "evening", text: clip(L.join("\n")), keyboard };
}

// ------------------------------------------------------------ sending
export async function send(chatId: string, text: string, keyboard?: Btn[][]) {
  return tg<{ message_id: number }>("sendMessage", {
    chat_id: chatId, text: clip(text), parse_mode: "HTML", link_preview_options: { is_disabled: true },
    ...(keyboard?.length ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
}
async function edit(chatId: string, messageId: number, b: Brief) {
  try {
    await tg("editMessageText", {
      chat_id: chatId, message_id: messageId, text: b.text, parse_mode: "HTML", link_preview_options: { is_disabled: true },
      reply_markup: { inline_keyboard: b.keyboard },
    });
  } catch (e) {
    if (!/not modified/i.test((e as Error).message)) throw e;
  }
}

export type SendResult = { ok: boolean; sent?: boolean; skipped?: string; error?: string };

/** Sends the morning brief or evening check-in. `scheduled` = from cron: respects the on/off switches and sends once a day. */
export async function sendBrief(kind: "morning" | "evening", opts: { scheduled?: boolean; chatId?: string } = {}): Promise<SendResult> {
  const s = await getSettings();
  const chatId = opts.chatId ?? s.tgChatId;
  if (!botToken()) return { ok: false, skipped: "TELEGRAM_BOT_TOKEN is not set" };
  if (!chatId) return { ok: false, skipped: "Telegram is not connected yet" };
  const last = kind === "morning" ? s.tgLastMorning : s.tgLastEvening;
  if (opts.scheduled) {
    if (!(kind === "morning" ? s.tgMorning : s.tgEvening)) return { ok: true, skipped: "turned off in the app" };
    if (last && localDay(last) === today()) return { ok: true, skipped: "already sent today" };
  }
  try {
    const b = kind === "morning" ? await morningBrief() : await eveningCheckin();
    await send(chatId, b.text, b.keyboard);
    if (opts.scheduled) await saveSettings(kind === "morning" ? { tgLastMorning: new Date().toISOString() } : { tgLastEvening: new Date().toISOString() });
    return { ok: true, sent: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** A plain note to the owner (used by Claude). */
export async function notifyOwner(text: string, from = "Claude"): Promise<SendResult> {
  const s = await getSettings();
  if (!botToken()) return { ok: false, skipped: "TELEGRAM_BOT_TOKEN is not set" };
  if (!s.tgChatId) return { ok: false, skipped: "Telegram is not connected yet" };
  const body = text.trim().slice(0, 3500);
  if (!body) return { ok: false, error: "Empty message" };
  await send(s.tgChatId, `🤖 <b>${esc(from)}</b>\n${esc(body)}`);
  return { ok: true, sent: true };
}

// ------------------------------------------------------------ connecting
export const COMMANDS = [
  { command: "today", description: "Today's brief: tasks, habits, Sahla numbers" },
  { command: "checkin", description: "Evening check-in: tick habits" },
  { command: "add", description: "Add a task (or just send any text)" },
  { command: "log", description: "Save a line to your daily log" },
  { command: "metric", description: "Record a number, e.g. /metric bot starts 12" },
  { command: "help", description: "What I can do" },
];

/** Points the bot at this app (webhook + commands) and creates a one-time link code. */
export async function connectBot(appUrl: string): Promise<{ bot: string; link: string; code: string }> {
  if (!botToken()) throw new Error("Add TELEGRAM_BOT_TOKEN in Vercel first, then redeploy.");
  const me = await tg<{ username: string }>("getMe");
  await tg("setWebhook", {
    url: `${appUrl}/api/telegram`, secret_token: webhookSecret(), allowed_updates: ["message", "callback_query"], drop_pending_updates: true,
  });
  await tg("setMyCommands", { commands: COMMANDS });
  const code = randomBytes(8).toString("hex");
  await saveSettings({ tgBot: me.username, tgAppUrl: appUrl, tgLinkCode: code, tgLinkExpires: new Date(Date.now() + 15 * 60_000).toISOString() });
  return { bot: me.username, link: `https://t.me/${me.username}?start=${code}`, code };
}
export async function disconnectBot() {
  await tg("deleteWebhook").catch(() => undefined);
  await saveSettings({ tgChatId: "", tgUser: "", tgLinkCode: "", tgLinkExpires: "" });
}
export async function webhookInfo(): Promise<{ url: string; pending: number; lastError: string | null; lastErrorAt: string | null } | null> {
  if (!botToken()) return null;
  const r = await tg<{ url: string; pending_update_count: number; last_error_message?: string; last_error_date?: number }>("getWebhookInfo");
  return {
    url: r.url, pending: r.pending_update_count ?? 0, lastError: r.last_error_message ?? null,
    lastErrorAt: r.last_error_date ? new Date(r.last_error_date * 1000).toISOString() : null,
  };
}

// ------------------------------------------------------------ incoming updates
type TgUser = { id: number; first_name?: string; username?: string };
type TgMessage = {
  message_id: number; chat: { id: number; type: string }; from?: TgUser; text?: string;
  reply_to_message?: { text?: string; from?: TgUser & { is_bot?: boolean } };
};
type TgCallback = { id: string; from: TgUser; data?: string; message?: { message_id: number; chat: { id: number } } };
export type TgUpdate = { update_id: number; message?: TgMessage; callback_query?: TgCallback };

const HELP = [
  "<b>Your planner bot</b>",
  "/today: today's brief (tasks, habits, Sahla numbers)",
  "/checkin: evening check-in, tick your habits",
  "/add Call supplier tomorrow !high: add a task (or just send any text)",
  "/log Posted 2 stories: save a line to your daily log",
  "/metric bot starts 12: record a number",
  "",
  "<b>Tips</b> for tasks: <code>in:studies</code> picks the area, <code>#project</code> the project, <code>fri</code> or <code>+3d</code> the due date, <code>!high</code> the priority, <code>every:mon,wed</code> makes it repeat. Without <code>in:</code> it goes to Sahla.",
].join("\n");

export async function handleUpdate(u: TgUpdate): Promise<void> {
  if (u.callback_query) return onCallback(u.callback_query);
  if (u.message) return onMessage(u.message);
}

async function onMessage(m: TgMessage) {
  if (m.chat?.type !== "private") return;
  const chatId = String(m.chat.id);
  const text = (m.text ?? "").trim();
  const s = await getSettings();
  const cmd = /^\/([a-z_]+)(?:@\w+)?(?:\s+([\s\S]*))?$/i.exec(text);
  const name = cmd?.[1].toLowerCase();
  const args = (cmd?.[2] ?? "").trim();

  if (name === "start") return onStart(chatId, args, m.from, s);
  if (!s.tgChatId || chatId !== s.tgChatId) {
    await send(chatId, "🔒 This is a private planner bot.");
    return;
  }
  try {
    if (!text) return void (await send(chatId, "I only read text messages. Send /help to see what I can do."));
    switch (name) {
      case undefined:
        if (m.reply_to_message?.from?.is_bot && m.reply_to_message.text?.includes(EVENING_TITLE)) return addLogFrom(chatId, text);
        return addTaskFrom(chatId, text);
      case "today": case "brief": case "morning":
        return void (await sendBrief("morning", { chatId }));
      case "checkin": case "evening": case "habits":
        return void (await sendBrief("evening", { chatId }));
      case "add": case "task": case "t":
        return addTaskFrom(chatId, args);
      case "log": case "l":
        return addLogFrom(chatId, args);
      case "metric": case "m":
        return addMetricFrom(chatId, args);
      default:
        return void (await send(chatId, HELP));
    }
  } catch (e) {
    await send(chatId, `⚠️ ${esc((e as Error).message)}`).catch(() => undefined);
  }
}

async function onStart(chatId: string, code: string, from: TgUser | undefined, s: Settings) {
  const valid = code && s.tgLinkCode && Date.parse(s.tgLinkExpires) > Date.now() && (await safeEqual(code, s.tgLinkCode));
  if (valid) {
    await saveSettings({ tgChatId: chatId, tgUser: from?.first_name ?? from?.username ?? "", tgLinkCode: "", tgLinkExpires: "" });
    await send(chatId, `✅ <b>Connected${from?.first_name ? `, ${esc(from.first_name)}` : ""}!</b>\nI'll send your brief every morning and a check-in every evening (Algeria time).\n\n${HELP}`);
    return;
  }
  if (s.tgChatId && chatId === s.tgChatId) return void (await send(chatId, HELP));
  await send(chatId, code
    ? "⌛ This link expired. Open the planner → Telegram → Connect to get a new one."
    : "🔒 This is a private planner bot. Connect it from the planner: Telegram → Connect.");
}

async function addTaskFrom(chatId: string, text: string) {
  const [projects, areas] = await Promise.all([listProjects(), listAreas({ includeHidden: true })]);
  const p = parseQuickAdd(text, projects, areas);
  if (!p.title) return void (await send(chatId, "Write what to do, e.g. <code>/add Call supplier tomorrow !high</code>"));
  const t = await saveTask({
    title: p.title, priority: p.priority, assignee: p.assignee, due: p.due, repeat: p.repeat ?? null,
    projectId: p.projectId ?? null, areaId: p.areaId ?? SAHLA,
  });
  const area = areas.find((a) => a.id === t.areaId);
  const bits = [
    area ? `${emoji(area)} ${esc(area.name)}` : "", p.projectName ? `📁 ${esc(p.projectName)}` : "", t.due ? `📅 ${fmtDay(t.due)}` : "",
    t.repeat ? `🔁 ${repeatLabel(t.repeat)}` : "", t.priority === "high" ? "❗ high" : "",
  ].filter(Boolean);
  await send(chatId, `➕ <b>Task added:</b> ${esc(t.title)}\n<i>${bits.join(" · ")}</i>`, [[
    { text: "✓ Done", callback_data: `x:d:${t.id}` }, { text: "↩️ Undo", callback_data: `x:u:${t.id}` },
  ]]);
}

async function addLogFrom(chatId: string, raw: string) {
  let text = raw.trim(), area: Area | null = null;
  const m = /(?:^|\s)in:(\S+)/i.exec(text);
  if (m) {
    area = await findArea(m[1]);
    if (area) text = text.replace(m[0], " ").replace(/\s+/g, " ").trim();
  }
  if (!text) return void (await send(chatId, "Write what happened, e.g. <code>/log Posted 2 stories, 5 new bot starts</code>"));
  const l = await addLog({ text, area: area?.id ?? SAHLA, author: "owner" });
  const a = area ?? (await findArea(SAHLA));
  await send(chatId, `📝 <b>Saved to your log</b>${a ? ` · ${emoji(a)} ${esc(a.name)}` : ""}`, [[{ text: "↩️ Undo", callback_data: `x:ul:${l.id}` }]]);
}

async function addMetricFrom(chatId: string, args: string) {
  const m = /^(.+?)\s*[:=]?\s+(-?\d+(?:[.,]\d+)?)$/.exec(args.trim());
  if (!m) return void (await send(chatId, "Send a name and a number, e.g. <code>/metric bot starts 12</code>"));
  const x = await addMetric({ name: m[1].trim(), value: m[2] });
  await send(chatId, `📈 <b>${esc(x.name)}</b> = ${fmtNum(x.value)} <i>(today)</i>`, [[{ text: "↩️ Undo", callback_data: `x:um:${x.id}` }]]);
}

async function onCallback(q: TgCallback) {
  const s = await getSettings();
  const chatId = String(q.message?.chat.id ?? "");
  const answer = (text: string) => tg("answerCallbackQuery", { callback_query_id: q.id, text: cut(text, 190) }).catch(() => undefined);
  if (!s.tgChatId || chatId !== s.tgChatId || !q.message) return void (await answer("Not allowed"));
  const [scope, action, id = ""] = String(q.data ?? "").split(":");
  let toast = "", after = "";
  try {
    if (action === "d") {
      const t = await getTask(id);
      if (!t) toast = "That task no longer exists";
      else if (t.status === "done") toast = "Already done";
      else {
        await saveTask({ id, status: "done" });
        toast = `Done: ${t.title} ✅`;
        after = "✅ Marked done";
      }
    } else if (action === "h") {
      const on = await toggleCheck(id);
      toast = on ? "Ticked ✅" : "Unticked";
    } else if (action === "u") {
      if (await getTask(id)) await deleteTask(id);
      toast = "Task removed";
      after = "↩️ Undone";
    } else if (action === "ul") {
      await deleteLog(id);
      toast = "Removed from your log";
      after = "↩️ Undone";
    } else if (action === "um") {
      await deleteMetric(id);
      toast = "Number removed";
      after = "↩️ Undone";
    }
  } catch (e) {
    toast = (e as Error).message;
  }
  await answer(toast);
  if (scope === "m" || scope === "e") {
    await edit(chatId, q.message.message_id, scope === "m" ? await morningBrief() : await eveningCheckin());
  } else if (scope === "x" && after) {
    await tg("editMessageReplyMarkup", {
      chat_id: chatId, message_id: q.message.message_id, reply_markup: { inline_keyboard: [[{ text: after, callback_data: "x:n:" }]] },
    }).catch(() => undefined);
  }
}
