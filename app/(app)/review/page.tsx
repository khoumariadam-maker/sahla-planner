import Link from "next/link";
import { CalendarCheck, ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { addDays, getSettings, listAreas, listDocs, today, weekNumbers, weekStart } from "@/lib/data";
import { fmtDay, minutesLabel } from "@/lib/dates";
import { AREA_ICONS } from "@/lib/area-style";
import { PageHeader, Ring } from "@/components/ui";
import { SubmitButton } from "@/components/client";
import { saveReviewAction } from "@/app/actions";
import { SAHLA } from "@/lib/types";

export default async function ReviewPage({ searchParams }: { searchParams: { week?: string } }) {
  await requireAuth();
  const s = await getSettings();
  const current = weekStart(s.weekStartsOn);
  // early in a new week (day 1–2), the review is about the week that just ended
  const daysIn = Math.round((Date.parse(today() + "T12:00:00Z") - Date.parse(current + "T12:00:00Z")) / 86400000);
  const fallback = daysIn < 2 ? addDays(current, -7) : current;
  const start = searchParams.week && /^\d{4}-\d{2}-\d{2}$/.test(searchParams.week) ? weekStart(s.weekStartsOn, searchParams.week) : fallback;
  const [n, areas, docs] = await Promise.all([weekNumbers(start), listAreas(), listDocs({ area: "personal" })]);
  const past = docs.filter((d) => d.title.startsWith("Weekly review")).slice(0, 8);
  const range = `${fmtDay(n.start, { day: "numeric", month: "short" })} → ${fmtDay(n.end, { day: "numeric", month: "short" })}`;
  const title = `Weekly review · ${range}`;
  const maxDone = Math.max(1, ...n.byArea.map((a) => a.done));
  const sahla = n.byArea.find((a) => a.area.id === SAHLA);
  const sahlaShare = n.totalMinutes ? Math.round(((sahla?.minutes ?? 0) / n.totalMinutes) * 100) : 0;
  const numbersMd = [
    "## Numbers",
    `- Tasks done: ${n.done.length}`,
    ...n.byArea.filter((a) => a.done || a.minutes).map((a) => `  - ${a.area.name}: ${a.done} done, ${minutesLabel(a.minutes)} focus`),
    `- Focus time: ${minutesLabel(n.totalMinutes)} (Sahla ${sahlaShare}%, target ${s.sahlaTarget}%)`,
    `- Habits: ${n.habitRate}%`,
    ...n.sahlaMetrics.map((m) => `- Sahla · ${m.name}: ${m.sum} this week${m.last !== null ? ` (last ${m.last})` : ""}`),
    ...n.goals.map((g) => `- Goal “${g.goal.title}”: ${g.percent}% (${g.onTrack ? "on track" : "behind"})`),
  ].join("\n");

  return (
    <>
      <PageHeader title="Weekly review" sub="10 minutes on Sunday: look back, then plan the week">
        <div className="flex items-center gap-1 rounded-xl bg-mist p-1">
          <Link href={`/review?week=${addDays(start, -7)}`} className="rounded-lg p-1.5 text-muted hover:bg-paper hover:text-ink" aria-label="Previous week"><ChevronLeft className="h-4 w-4" /></Link>
          <span className="px-2 text-xs font-semibold">{range}</span>
          <Link href={`/review?week=${addDays(start, 7)}`} className={`rounded-lg p-1.5 text-muted hover:bg-paper hover:text-ink ${start >= current ? "pointer-events-none opacity-30" : ""}`} aria-label="Next week"><ChevronRight className="h-4 w-4" /></Link>
        </div>
      </PageHeader>

      <div className="stagger mb-6 grid gap-4 lg:grid-cols-3">
        <section className="card lg:col-span-2" style={{ ["--i" as string]: 0 } as React.CSSProperties}>
          <h2 className="h2 mb-4">Done & focus by area</h2>
          <div className="space-y-3">
            {n.byArea.map((a, i) => {
              const Icon = AREA_ICONS[a.area.icon];
              return (
                <div key={a.area.id} className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: a.area.color }}>{Icon && <Icon className="h-3.5 w-3.5" />}</span>
                  <span className="w-28 truncate text-sm font-semibold">{a.area.name}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-mist">
                    <div className="h-full origin-left animate-grow-x rounded-full" style={{ width: `${(a.done / maxDone) * 100}%`, background: a.area.color, animationDelay: `${i * 80}ms` }} />
                  </div>
                  <span className="w-28 text-right text-xs tabular-nums text-muted"><b className="text-ink">{a.done}</b> done · {minutesLabel(a.minutes)}</span>
                </div>
              );
            })}
          </div>
        </section>
        <section className="card flex flex-col items-center justify-center gap-4" style={{ ["--i" as string]: 1 } as React.CSSProperties}>
          <div className="flex gap-6">
            <div className="text-center"><Ring percent={n.habitRate} size={76} stroke={8} /><p className="mt-1 text-xs font-semibold text-muted">habits</p></div>
            <div className="text-center"><Ring percent={sahlaShare} size={76} stroke={8} color="#E10600" /><p className="mt-1 text-xs font-semibold text-muted">Sahla time</p></div>
          </div>
          <p className="text-center text-sm"><b>{n.done.length}</b> tasks done · <b>{minutesLabel(n.totalMinutes)}</b> focus</p>
          <p className={`chip ${sahlaShare >= s.sahlaTarget ? "bg-ink text-white" : "bg-brand/10 text-brand"}`}>Sahla target {s.sahlaTarget}%</p>
        </section>
        {(n.sahlaMetrics.length > 0 || n.goals.length > 0) && (
          <section className="card lg:col-span-3" style={{ ["--i" as string]: 2 } as React.CSSProperties}>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h2 className="h2 mb-2">Sahla numbers this week</h2>
                {n.sahlaMetrics.length ? (
                  <ul className="space-y-1.5 text-sm">{n.sahlaMetrics.map((m) => <li key={m.name} className="flex justify-between"><span className="text-neutral-600">{m.name}</span><b className="tabular-nums">{m.sum}</b></li>)}</ul>
                ) : <p className="text-sm text-muted">Log Sahla metrics (bot starts, buyers…) to see them here.</p>}
              </div>
              <div>
                <h2 className="h2 mb-2">Goals</h2>
                <ul className="space-y-2">
                  {n.goals.map((g) => (
                    <li key={g.goal.id} className="text-sm">
                      <div className="flex justify-between"><span className="truncate" dir="auto">{g.goal.title}</span><b className={g.onTrack ? "" : "text-brand"}>{g.percent}%</b></div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mist"><div className="h-full origin-left animate-grow-x rounded-full bg-ink" style={{ width: `${g.percent}%` }} /></div>
                    </li>
                  ))}
                  {!n.goals.length && <li className="text-sm text-muted">No active goals.</li>}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>

      <form action={saveReviewAction} className="card space-y-5 animate-fade-up">
        <input type="hidden" name="start" value={n.start} />
        <input type="hidden" name="end" value={n.end} />
        <input type="hidden" name="title" value={title} />
        <input type="hidden" name="numbers" value={numbersMd} />
        <h2 className="h2"><CalendarCheck className="h-4 w-4" /> Your review</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div><label className="label" htmlFor="wins">Wins</label><textarea id="wins" name="wins" rows={4} className="input" placeholder="What went well?" dir="auto" /></div>
          <div><label className="label" htmlFor="blocks">What blocked me</label><textarea id="blocks" name="blocks" rows={4} className="input" placeholder="What slowed you down?" dir="auto" /></div>
          <div><label className="label" htmlFor="lessons">Lessons</label><textarea id="lessons" name="lessons" rows={4} className="input" placeholder="What will you do differently?" dir="auto" /></div>
        </div>
        <div>
          <p className="label">Top 3 for next week, per area (Sahla first)</p>
          <div className="grid gap-3 md:grid-cols-2">
            {areas.map((a) => {
              const Icon = AREA_ICONS[a.icon];
              return (
                <div key={a.id} className="rounded-xl border border-line p-3" style={{ borderLeft: `3px solid ${a.color}` }}>
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-bold">{Icon && <Icon className="h-4 w-4" style={{ color: a.color }} />} {a.name}</p>
                  <div className="space-y-1.5">
                    {[1, 2, 3].map((i) => <input key={i} name={`top_${a.id}_${i}`} placeholder={`${i}.`} className="input py-1.5" dir="auto" />)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="createTasks" value="1" defaultChecked className="h-4 w-4 accent-[#0A0A0A]" />
          Create these as tasks, due at the end of next week
        </label>
        <SubmitButton>Save review</SubmitButton>
      </form>

      {past.length > 0 && (
        <section className="card mt-6">
          <h2 className="h2 mb-2"><FileText className="h-4 w-4" /> Past reviews</h2>
          <ul className="divide-y divide-line">
            {past.map((d) => (
              <li key={d.id}><Link href={`/docs/${d.id}`} className="flex justify-between py-2 text-sm hover:underline"><span>{d.title}</span><span className="text-xs text-muted">{fmtDay(d.updatedAt.slice(0, 10))}</span></Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
