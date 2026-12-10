import { requireAuth } from "@/lib/session";
import { getSettings, listTasks } from "@/lib/data";
import { fmtDay, localDay, nowHHMM, today } from "@/lib/dates";
import { appUrl } from "@/lib/app-url";
import { listDevices, publicKey } from "@/lib/push";
import { eveningPayload, habitsPayload, morningPayload, taskPayload } from "@/lib/notify";
import { timerText } from "@/lib/notify-text";
import { PageHeader, SectionHeader } from "@/components/ui";
import { AndroidPreview, CopyChip, DeviceRow, NotifyRow, PhoneCard, SecretMaker, type PreviewItem } from "@/components/notifications";

export const dynamic = "force-dynamic";

function ago(iso: string): string {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
}

export default async function NotificationsPage() {
  await requireAuth();
  const [s, devices, key, open, morning, evening, habits] = await Promise.all([
    getSettings(), listDevices(), publicKey(), listTasks({ openOnly: true }), morningPayload(), eveningPayload(), habitsPayload(),
  ]);
  // preview: the next reminder coming up, else an example on the first open task
  const nowKey = `${today()} ${nowHHMM()}`;
  const next = open.filter((t) => t.remindAt && t.due && `${t.due} ${t.remindAt}` >= nowKey)
    .sort((a, b) => `${a.due} ${a.remindAt}`.localeCompare(`${b.due} ${b.remindAt}`))[0];
  const sample = next ?? (open[0] ? { ...open[0], remindAt: "14:30" } : null);
  const task = sample ? await taskPayload(sample) : null;
  const cronSet = (process.env.CRON_SECRET ?? "").length >= 16;
  const tickActive = !!s.ntLastTick && Date.now() - Date.parse(s.ntLastTick) < 30 * 60_000;
  const tickUrl = `${appUrl()}/api/cron/tick`;
  const timer = timerText("focus", s.focusMinutes, "Sahla");

  const items: PreviewItem[] = [
    { key: "m", title: morning.title, body: morning.body, when: s.ntMorningAt, on: s.ntMorning },
    ...(task ? [{ key: "t", title: task.title, body: task.body, actions: task.actions?.map((a) => a.title), when: sample!.remindAt ?? "", on: s.ntTasks }] : []),
    { key: "f", title: timer.title, body: timer.body, when: "timer", on: s.ntTimer },
    { key: "e", title: evening.title, body: evening.body, when: s.ntEveningAt, on: s.ntEvening },
    ...(habits ? [{ key: "h", title: habits.title, body: habits.body, actions: habits.actions?.map((a) => a.title), when: s.ntHabitsAt, on: s.ntHabits }] : []),
  ];

  return (
    <>
      <PageHeader title="Notifications" sub="Your planner on your phone’s lock screen" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <PhoneCard publicKey={key} devices={devices.length} />

          <section className="card">
            <SectionHeader title="What you get" />
            <div className="divide-y divide-line">
              <NotifyRow title="Morning brief" desc="Today’s tasks (Sahla first), overdue, habits" switchKey="ntMorning" on={s.ntMorning} timeKey="ntMorningAt" time={s.ntMorningAt} />
              <NotifyRow title="Task reminders" desc="At the time you set on a task" switchKey="ntTasks" on={s.ntTasks}
                hint="Add a time when you create a task, e.g. “Call supplier 14:30”, or on the task page." />
              <NotifyRow title="Focus timer" desc="When a focus or break session ends, even with the screen off" switchKey="ntTimer" on={s.ntTimer} />
              <NotifyRow title="Evening check-in" desc="What you finished, what is still open, a line for your log" switchKey="ntEvening" on={s.ntEvening} timeKey="ntEveningAt" time={s.ntEveningAt} />
              <NotifyRow title="Habit nudge" desc="Only if habits are still unticked, with buttons to tick them" switchKey="ntHabits" on={s.ntHabits} timeKey="ntHabitsAt" time={s.ntHabitsAt} />
            </div>
          </section>

          <section className="card">
            <SectionHeader title="Exact times" className="mb-2" />
            <p className={`flex items-center gap-2 text-sm font-medium ${tickActive ? "text-ink" : "text-muted"}`}>
              <span className={`h-2 w-2 rounded-full ${tickActive ? "bg-[#1D8A5F]" : "bg-neutral-300"}`} />
              {tickActive ? `On · last check ${ago(s.ntLastTick)}` : s.ntLastTick ? `Stopped · last check ${ago(s.ntLastTick)}` : "Not set up yet"}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {tickActive
                ? "Notifications arrive at your times. Task reminders and the timer work."
                : "Without it, the morning brief, evening check-in and habit nudge still come once a day, sometime between 07–08, 20–21 and 22–23 (Vercel’s free plan). Your own times, task reminders and the timer need a free scheduler that calls the planner every minute. About 3 minutes to set up:"}
            </p>
            <details className="group/d mt-3" open={!tickActive}>
              <summary className="cursor-pointer select-none rounded text-xs font-semibold text-muted transition-colors hover:text-ink">{tickActive ? "Show the setup" : "How to set it up"}</summary>
              <ol className="mt-3 space-y-3 text-sm">
                <li className="flex gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mist text-[11px] font-semibold">1</span>
                  <div className="min-w-0">
                    {cronSet
                      ? <p><b className="font-medium">CRON_SECRET</b> is set in Vercel.</p>
                      : <><p>In Vercel → Settings → Environment Variables, add <b className="font-medium">CRON_SECRET</b> with this value, then Redeploy:</p><div className="mt-1.5"><SecretMaker /></div></>}
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mist text-[11px] font-semibold">2</span>
                  <p className="min-w-0">Make a free account at <a href="https://cron-job.org" target="_blank" rel="noreferrer" className="font-medium text-ink underline decoration-neutral-300 underline-offset-2">cron-job.org</a> → <b className="font-medium">Create cronjob</b>.</p>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mist text-[11px] font-semibold">3</span>
                  <div className="min-w-0">URL: <CopyChip text={tickUrl} /> · Schedule: <b className="font-medium">every 1 minute</b>.</div>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mist text-[11px] font-semibold">4</span>
                  <div className="min-w-0">Advanced → Headers → add <CopyChip text="Authorization" /> with the value <code className="rounded bg-mist px-1 font-mono text-[12px]">Bearer </code> followed by your CRON_SECRET. Save.</div>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mist text-[11px] font-semibold">5</span>
                  <p className="min-w-0 text-muted">Reload this page after a minute: the dot above turns green.</p>
                </li>
              </ol>
            </details>
          </section>

          {devices.length > 0 && (
            <section className="card">
              <SectionHeader title="Phones" count={devices.length} className="mb-1" />
              <ul className="divide-y divide-line">
                {devices.map((d) => (
                  <DeviceRow key={d.id} id={d.id} label={d.label} added={fmtDay(localDay(d.createdAt), { day: "numeric", month: "short" })}
                    lastOk={d.lastOk ? ago(d.lastOk) : ""} />
                ))}
              </ul>
            </section>
          )}
        </div>
        <AndroidPreview items={items} now={nowHHMM()} />
      </div>
    </>
  );
}
