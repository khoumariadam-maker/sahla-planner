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
/** First day of the week containing `date` (default today). startsOn: 0 = Sunday, 1 = Monday, 6 = Saturday. */
export function weekStart(startsOn = 0, date = today()): string {
  return addDays(date, -((weekday(date) - startsOn + 7) % 7));
}
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);
}
/** Algeria time now, "HH:MM". */
export function nowHHMM(): string {
  return new Date(Date.now() + 3600_000).toISOString().slice(11, 16);
}
export function hourNow(): number {
  return new Date(Date.now() + 3600_000).getUTCHours();
}
/** Algeria-local date (YYYY-MM-DD) of an ISO timestamp. */
export function localDay(iso: string): string {
  return new Date(Date.parse(iso) + 3600_000).toISOString().slice(0, 10);
}
export function fmtDay(date: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return new Date(date + "T12:00:00Z").toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}
/** "Today", "Tomorrow", "Wed", "3d late", "15 Dec" */
export function relDay(date: string): string {
  const diff = daysBetween(today(), date);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < 0) return `${-diff}d late`;
  if (diff < 7) return fmtDay(date, { weekday: "short" });
  return fmtDay(date, { day: "numeric", month: "short" });
}
/** Quarter of a date: { label: "Q4 2026", start, end } */
export function quarterOf(date = today()) {
  const y = Number(date.slice(0, 4)), q = Math.floor((Number(date.slice(5, 7)) - 1) / 3);
  const start = `${y}-${String(q * 3 + 1).padStart(2, "0")}-01`;
  const endMonth = q * 3 + 3;
  const end = addDays(endMonth === 12 ? `${y + 1}-01-01` : `${y}-${String(endMonth + 1).padStart(2, "0")}-01`, -1);
  return { label: `Q${q + 1} ${y}`, start, end };
}
export function minutesLabel(m: number): string {
  if (m < 60) return `${Math.round(m)}m`;
  const h = Math.floor(m / 60), r = Math.round(m % 60);
  return r ? `${h}h ${r}m` : `${h}h`;
}
