import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { addDays, defaultReviewStart, getSettings, listAreas, listDocs, weekReview, weekStart } from "@/lib/data";
import { fmtDay, minutesLabel } from "@/lib/dates";
import { AreaDot, PageHeader, Ring, SectionHeader } from "@/components/ui";
import { SubmitButton } from "@/components/client";
import { saveReviewAction } from "@/app/actions";

export default async function ReviewPage({ searchParams }: { searchParams: { week?: string } }) {
  await requireAuth();
  const s0 = await getSettings();
  const current = weekStart(s0.weekStartsOn);
  const start = searchParams.week && /^\d{4}-\d{2}-\d{2}$/.test(searchParams.week) ? weekStart(s0.weekStartsOn, searchParams.week) : defaultReviewStart(s0.weekStartsOn);
  const [{ n, settings: s, range, sahlaShare }, areas, docs] = await Promise.all([weekReview(start), listAreas(), listDocs({ area: "personal" })]);
  const past = docs.filter((d) => d.title.startsWith("Weekly review")).slice(0, 8);
  const maxDone = Math.max(1, ...n.byArea.map((a) => a.done));

  return (
    <>
      <PageHeader title="Weekly review" sub="10 minutes on Sunday: look back, then plan the week">
        <div className="flex items-center gap-0.5 rounded-lg bg-black/[.045] p-0.5">
          <Link href={`/review?week=${addDays(start, -7)}`} className="rounded-md p-1.5 text-muted transition-colors hover:bg-paper hover:text-ink" aria-label="Previous week"><ChevronLeft className="h-4 w-4" /></Link>
          <span className="px-2 text-xs font-semibold tabular-nums">{range}</span>
          <Link href={`/review?week=${addDays(start, 7)}`} className={`rounded-md p-1.5 text-muted transition-colors hover:bg-paper hover:text-ink ${start >= current ? "pointer-events-none opacity-30" : ""}`} aria-label="Next week"><ChevronRight className="h-4 w-4" /></Link>
        </div>
      </PageHeader>

      <div className="mb-6 grid gap-5 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <SectionHeader title="Done & focus by area" className="mb-4" />
          <div className="space-y-3">
            {n.byArea.map((a, i) => {
              return (
                <div key={a.area.id} className="flex items-center gap-3">
                  <AreaDot color={a.area.color} />
                  <span className="w-28 truncate text-sm font-medium">{a.area.name}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[.06]">
                    <div className="h-full origin-left animate-grow-x rounded-full" style={{ width: `${(a.done / maxDone) * 100}%`, background: a.area.color, animationDelay: `${i * 80}ms` }} />
                  </div>
                  <span className="w-28 text-right text-xs tabular-nums text-muted"><b className="font-semibold text-ink">{a.done}</b> done · {minutesLabel(a.minutes)}</span>
                </div>
              );
            })}
          </div>
        </section>
        <section className="card flex flex-col items-center justify-center gap-4">
          <div className="flex gap-6">
            <div className="text-center"><Ring percent={n.habitRate} size={64} stroke={5} /><p className="mt-1.5 text-xs text-muted">Habits</p></div>
            <div className="text-center"><Ring percent={sahlaShare} size={64} stroke={5} color="#E10600" /><p className="mt-1.5 text-xs text-muted">Sahla time</p></div>
          </div>
          <p className="text-center text-sm text-muted"><b className="font-semibold tabular-nums text-ink">{n.done.length}</b> tasks done · <b className="font-semibold tabular-nums text-ink">{minutesLabel(n.totalMinutes)}</b> focus</p>
          <p className={`inline-flex items-center gap-1.5 text-xs font-semibold ${sahlaShare >= s.sahlaTarget ? "text-ink" : "text-brand"}`}><span className={`h-1.5 w-1.5 rounded-full ${sahlaShare >= s.sahlaTarget ? "bg-ink" : "bg-brand"}`} />Sahla target {s.sahlaTarget}%</p>
        </section>
        {(n.sahlaMetrics.length > 0 || n.goals.length > 0) && (
          <section className="card lg:col-span-3">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h2 className="h2 mb-3">Sahla numbers this week</h2>
                {n.sahlaMetrics.length ? (
                  <ul className="space-y-1.5 text-sm">{n.sahlaMetrics.map((m) => <li key={m.name} className="flex justify-between"><span className="text-neutral-600">{m.name}</span><b className="tabular-nums">{m.sum}</b></li>)}</ul>
                ) : <p className="text-sm text-muted">Log Sahla metrics (bot starts, buyers…) to see them here.</p>}
              </div>
              <div>
                <h2 className="h2 mb-3">Goals</h2>
                <ul className="space-y-2">
                  {n.goals.map((g) => (
                    <li key={g.goal.id} className="text-sm">
                      <div className="flex justify-between gap-3"><span className="truncate" dir="auto">{g.goal.title}</span><b className={`font-semibold tabular-nums ${g.onTrack ? "" : "text-brand"}`}>{g.percent}%</b></div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-black/[.06]"><div className="h-full origin-left animate-grow-x rounded-full bg-ink" style={{ width: `${g.percent}%` }} /></div>
                    </li>
                  ))}
                  {!n.goals.length && <li className="text-sm text-muted">No active goals.</li>}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>

      <form action={saveReviewAction} className="card space-y-6">
        <input type="hidden" name="start" value={n.start} />
        <h2 className="h2">Your review</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div><label className="label" htmlFor="wins">Wins</label><textarea id="wins" name="wins" rows={4} className="input" placeholder="What went well?" dir="auto" /></div>
          <div><label className="label" htmlFor="blocks">What blocked me</label><textarea id="blocks" name="blocks" rows={4} className="input" placeholder="What slowed you down?" dir="auto" /></div>
          <div><label className="label" htmlFor="lessons">Lessons</label><textarea id="lessons" name="lessons" rows={4} className="input" placeholder="What will you do differently?" dir="auto" /></div>
        </div>
        <div>
          <p className="label">Top 3 for next week, per area (Sahla first)</p>
          <div className="grid gap-3 md:grid-cols-2">
            {areas.map((a) => {
              return (
                <div key={a.id} className="rounded-xl bg-[#FAFAFA] p-3 ring-1 ring-inset ring-line">
                  <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><AreaDot color={a.color} /> {a.name}</p>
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
          <h2 className="h2 mb-2">Past reviews</h2>
          <ul className="divide-y divide-line">
            {past.map((d) => (
              <li key={d.id}><Link href={`/docs/${d.id}`} className="-mx-2 flex justify-between rounded-lg px-2 py-2 text-sm transition-colors hover:bg-mist/70"><span>{d.title}</span><span className="text-xs text-muted">{fmtDay(d.updatedAt.slice(0, 10))}</span></Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
