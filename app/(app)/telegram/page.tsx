import { Terminal } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getSettings } from "@/lib/data";
import { hourNow } from "@/lib/dates";
import { botToken, cronReady, eveningCheckin, morningBrief, webhookInfo } from "@/lib/telegram";
import { PageHeader } from "@/components/ui";
import { BriefSchedule, PhonePreview, TelegramSetup } from "@/components/telegram";

export const dynamic = "force-dynamic";

const COMMANDS: { cmd: string; what: string; example?: string }[] = [
  { cmd: "any text", what: "becomes a task (Sahla unless you write in:area)", example: "Call supplier tomorrow !high" },
  { cmd: "/today", what: "today's brief, any time" },
  { cmd: "/checkin", what: "evening check-in: tick habits" },
  { cmd: "/log", what: "a line in your daily log", example: "/log Posted 2 stories in:sahla" },
  { cmd: "/metric", what: "record a number", example: "/metric bot starts 12" },
  { cmd: "reply", what: "to the evening check-in: saved to your log" },
];

export default async function TelegramPage() {
  await requireAuth();
  const s = await getSettings();
  const tokenSet = !!botToken();
  const linked = !!s.tgChatId;
  const [morning, evening, info] = await Promise.all([
    morningBrief(),
    eveningCheckin(),
    tokenSet && linked ? webhookInfo().catch(() => null) : Promise.resolve(null),
  ]);
  const expected = s.tgAppUrl ? `${s.tgAppUrl}/api/telegram` : "";
  const mismatch = !!(info && expected && info.url !== expected);

  return (
    <>
      <PageHeader title="Telegram bot" sub="Your day in Telegram: a morning brief, an evening check-in, and capture from anywhere" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          <TelegramSetup tokenSet={tokenSet} cronSet={cronReady()} linked={linked} user={s.tgUser} bot={s.tgBot}
            webhookError={info?.lastError ?? null} webhookMismatch={mismatch} />
          <BriefSchedule morning={s.tgMorning} evening={s.tgEvening} lastMorning={s.tgLastMorning} lastEvening={s.tgLastEvening} ready={tokenSet && linked} />
          <section className="card animate-fade-up" style={{ animationDelay: "120ms" }}>
            <h2 className="h2 mb-3"><Terminal className="h-4 w-4" /> Talk to it</h2>
            <ul className="stagger divide-y divide-line">
              {COMMANDS.map((c, i) => (
                <li key={c.cmd} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5 text-sm" style={{ ["--i" as string]: i } as React.CSSProperties}>
                  <code className="rounded-lg bg-ink px-2 py-0.5 font-mono text-xs font-semibold text-white">{c.cmd}</code>
                  <span className="flex-1 text-neutral-700">{c.what}</span>
                  {c.example && <code className="w-full rounded-lg bg-mist px-2 py-1 font-mono text-xs text-neutral-600 sm:w-auto">{c.example}</code>}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Tasks understand the same shortcuts as quick-add: <code>#project</code>, <code>fri</code>, <code>+3d</code>, <code>!high</code>, <code>every:mon,wed</code>. Every message gets an Undo button.</p>
          </section>
        </div>
        <PhonePreview morning={morning} evening={evening} bot={s.tgBot} initialTab={hourNow() >= 15 ? "evening" : "morning"} />
      </div>
    </>
  );
}
