import { addDays, nowHHMM, today, weekday } from "./dates";
import type { Assignee, Priority, Repeat } from "./types";

/**
 * Smart quick-add: "Revise chapter 3 in:studies !high fri every:mon,thu"
 *   #project            name or start of a word: #store, #organic
 *   in:area             in:sahla, in:studies, in:sport…
 *   !high !med !low     also !h !m !l, !1 !2 !3
 *   @me @claude @codex @ag @dev
 *   today, tomorrow (tmr), mon…sun, +3d, +2w, 2026-12-10, 10/12 (day/month)
 *   every:day  every:week  every:month  every:mon,wed,fri
 *   14:30  9:05  14h30  a reminder time (phone notification); without a date: today, or tomorrow if it has passed
 * Everything else stays in the title. Pure: runs live in the browser (preview) and on the server.
 */
export interface Parsed {
  title: string;
  priority?: Priority;
  assignee?: Assignee;
  projectId?: string;
  projectName?: string;
  areaId?: string;
  areaName?: string;
  due?: string;
  repeat?: Repeat;
  remindAt?: string; // "HH:MM"
}
type Named = { id: string; name: string };

const PRIO: Record<string, Priority> = { h: "high", high: "high", "1": "high", m: "medium", med: "medium", medium: "medium", "2": "medium", l: "low", low: "low", "3": "low" };
const WHO: Record<string, Assignee> = { me: "owner", owner: "owner", claude: "claude", codex: "codex", ag: "antigravity", antigravity: "antigravity", dev: "dev" };
const DAY_ALIASES: Record<string, number> = {
  sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2, wed: 3, weds: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6,
};
const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "");

function parseDate(tok: string): string | null {
  const t = tok.toLowerCase();
  if (t === "today" || t === "tdy") return today();
  if (t === "tomorrow" || t === "tmr" || t === "tmrw") return addDays(today(), 1);
  if (t in DAY_ALIASES) {
    let n = (DAY_ALIASES[t] - weekday(today()) + 7) % 7;
    if (n === 0) n = 7; // "fri" on a Friday = next Friday
    return addDays(today(), n);
  }
  let m = /^\+(\d{1,3})d$/.exec(t);
  if (m) return addDays(today(), Number(m[1]));
  m = /^\+(\d{1,2})w$/.exec(t);
  if (m) return addDays(today(), Number(m[1]) * 7);
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  m = /^(\d{1,2})\/(\d{1,2})$/.exec(t);
  if (m) {
    const y = Number(today().slice(0, 4));
    const mk = (yy: number) => `${yy}-${m![2].padStart(2, "0")}-${m![1].padStart(2, "0")}`;
    const c = mk(y);
    return c < today() ? mk(y + 1) : c;
  }
  return null;
}

function parseRepeat(spec: string): Repeat | null {
  const s = spec.toLowerCase();
  if (["day", "daily", "d"].includes(s)) return { freq: "daily" };
  if (["week", "weekly", "w"].includes(s)) return { freq: "weekly" };
  if (["month", "monthly", "m"].includes(s)) return { freq: "monthly" };
  const days = s.split(",").map((x) => DAY_ALIASES[x.trim()]);
  if (days.length && days.every((d) => d !== undefined)) return { freq: "weekly", days: Array.from(new Set(days)).sort() };
  return null;
}

function match(list: Named[], q: string): Named | undefined {
  const s = slug(q);
  if (!s) return undefined;
  return list.find((x) => slug(x.name) === s) ?? list.find((x) => slug(x.name).startsWith(s)) ??
    list.find((x) => x.name.toLowerCase().split(/[\s&]+/).some((w) => slug(w).startsWith(s)));
}

export function parseQuickAdd(text: string, projects: Named[], areas: Named[] = []): Parsed {
  const out: Parsed = { title: "" };
  const keep: string[] = [];
  for (const tok of text.trim().split(/\s+/)) {
    if (!tok) continue;
    const low = tok.toLowerCase();
    if (low.startsWith("!") && PRIO[low.slice(1)] && !out.priority) { out.priority = PRIO[low.slice(1)]; continue; }
    if (low.startsWith("@") && WHO[low.slice(1)] && !out.assignee) { out.assignee = WHO[low.slice(1)]; continue; }
    if (low.startsWith("in:") && !out.areaId) {
      const a = match(areas, tok.slice(3));
      if (a) { out.areaId = a.id; out.areaName = a.name; continue; }
    }
    if (low.startsWith("every:") && !out.repeat) {
      const r = parseRepeat(tok.slice(6));
      if (r) { out.repeat = r; continue; }
    }
    if (tok.startsWith("#") && tok.length > 1 && !out.projectId) {
      const p = match(projects, tok.slice(1));
      if (p) { out.projectId = p.id; out.projectName = p.name; continue; }
    }
    if (!out.remindAt) {
      const m = /^(?:at:)?(\d{1,2})[:h](\d{2})$/i.exec(tok);
      if (m && Number(m[1]) <= 23 && Number(m[2]) <= 59) { out.remindAt = `${m[1].padStart(2, "0")}:${m[2]}`; continue; }
    }
    if (!out.due) {
      const d = parseDate(tok);
      if (d) { out.due = d; continue; }
    }
    keep.push(tok);
  }
  out.title = keep.join(" ");
  if (out.remindAt && !out.due) out.due = out.remindAt >= nowHHMM() ? today() : addDays(today(), 1);
  return out;
}
