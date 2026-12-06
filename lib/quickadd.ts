import { addDays, today, weekday } from "./dates";
import type { Assignee, Priority } from "./types";

/**
 * Smart quick-add: "Film the bot flow #store !high @claude tomorrow"
 *   #project   (name, start of a word or no spaces: #store, #organic-content)
 *   !high !med !low  (also !h !m !l, !1 !2 !3)
 *   @me @claude @codex @ag @antigravity @dev
 *   today, tomorrow (tmr), mon…sun, +3d, 2026-12-10, 10/12 (day/month)
 * Anything else stays in the title. Pure function: used live in the browser (preview) and on the server.
 */
export interface Parsed {
  title: string;
  priority?: Priority;
  assignee?: Assignee;
  projectId?: string;
  projectName?: string;
  due?: string;
}

const PRIO: Record<string, Priority> = { h: "high", high: "high", "1": "high", m: "medium", med: "medium", medium: "medium", "2": "medium", l: "low", low: "low", "3": "low" };
const WHO: Record<string, Assignee> = { me: "owner", owner: "owner", claude: "claude", codex: "codex", ag: "antigravity", antigravity: "antigravity", dev: "dev" };
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DAY_ALIASES: Record<string, string> = {
  sun: "sun", sunday: "sun", mon: "mon", monday: "mon", tue: "tue", tues: "tue", tuesday: "tue",
  wed: "wed", weds: "wed", wednesday: "wed", thu: "thu", thur: "thu", thurs: "thu", thursday: "thu",
  fri: "fri", friday: "fri", sat: "sat", saturday: "sat",
};
const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "");

function parseDate(tok: string): string | null {
  const t = tok.toLowerCase();
  if (t === "today" || t === "tdy") return today();
  if (t === "tomorrow" || t === "tmr" || t === "tmrw") return addDays(today(), 1);
  const d = DAYS.indexOf(DAY_ALIASES[t] ?? "");
  if (d >= 0) {
    let n = (d - weekday(today()) + 7) % 7;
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

export function parseQuickAdd(text: string, projects: { id: string; name: string }[]): Parsed {
  const out: Parsed = { title: "" };
  const keep: string[] = [];
  for (const tok of text.trim().split(/\s+/)) {
    if (!tok) continue;
    if (tok.startsWith("!") && PRIO[tok.slice(1).toLowerCase()] && !out.priority) {
      out.priority = PRIO[tok.slice(1).toLowerCase()];
      continue;
    }
    if (tok.startsWith("@") && WHO[tok.slice(1).toLowerCase()] && !out.assignee) {
      out.assignee = WHO[tok.slice(1).toLowerCase()];
      continue;
    }
    if (tok.startsWith("#") && tok.length > 1 && !out.projectId) {
      const s = slug(tok.slice(1));
      const p =
        projects.find((x) => slug(x.name) === s) ??
        projects.find((x) => slug(x.name).startsWith(s)) ??
        projects.find((x) => x.name.toLowerCase().split(/\s+/).some((w) => slug(w).startsWith(s)));
      if (p) {
        out.projectId = p.id;
        out.projectName = p.name;
        continue;
      }
    }
    if (!out.due) {
      const d = parseDate(tok);
      if (d) {
        out.due = d;
        continue;
      }
    }
    keep.push(tok);
  }
  out.title = keep.join(" ");
  return out;
}
