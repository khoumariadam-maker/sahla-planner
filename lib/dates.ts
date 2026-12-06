/** Date helpers (pure, safe in client and server). Algeria = UTC+1, no DST. */
export function today(): string {
  return new Date(Date.now() + 3600_000).toISOString().slice(0, 10);
}
export function addDays(date: string, n: number): string {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function weekday(date: string): number {
  return new Date(date + "T12:00:00Z").getUTCDay(); // 0 = Sunday
}
/** Monday of the current week (Algeria time). */
export function weekStart(): string {
  const t = today();
  return addDays(t, -((weekday(t) + 6) % 7));
}
export function hourNow(): number {
  return new Date(Date.now() + 3600_000).getUTCHours();
}
export function fmtDay(date: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return new Date(date + "T12:00:00Z").toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}
/** "today", "tomorrow", "in 3 days", "2 days late"… */
export function relDay(date: string): string {
  const diff = Math.round((Date.parse(date + "T12:00:00Z") - Date.parse(today() + "T12:00:00Z")) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < 0) return `${-diff}d late`;
  if (diff < 7) return fmtDay(date, { weekday: "short" });
  return fmtDay(date, { day: "numeric", month: "short" });
}
