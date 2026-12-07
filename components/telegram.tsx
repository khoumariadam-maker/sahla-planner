"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle, Check, Clock, Copy, ExternalLink, KeyRound, Loader2, MessageCircle, Moon, RefreshCw, Send, Sun, Unplug, Zap,
} from "lucide-react";
import {
  connectTelegramAction, disconnectTelegramAction, sendBriefNowAction, setBriefAction, telegramStatusAction,
} from "@/app/actions";
import { celebrate } from "./confetti";

type Btn = { text: string; callback_data?: string; url?: string };
export type BriefView = { kind: "morning" | "evening"; text: string; keyboard: Btn[][] };

const spring = { type: "spring", stiffness: 420, damping: 32 } as const;

// ------------------------------------------------------------ small pieces
function CopyChip({ text, label }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => { navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1400); }).catch(() => undefined); }}
      className="group inline-flex max-w-full items-center gap-1.5 rounded-lg bg-ink px-2 py-1 font-mono text-[12px] text-white transition active:scale-95"
      title="Copy"
    >
      <span className="truncate">{label ?? text}</span>
      <AnimatePresence mode="wait" initial={false}>
        {done
          ? <motion.span key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Check className="h-3.5 w-3.5 text-emerald-300" /></motion.span>
          : <motion.span key="cp" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Copy className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" /></motion.span>}
      </AnimatePresence>
    </button>
  );
}

function StepDot({ n, done, active }: { n: number; done: boolean; active: boolean }) {
  return (
    <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors duration-300 ${done ? "bg-emerald-600 text-white" : active ? "bg-ink text-white" : "bg-mist text-muted"}`}>
      {active && !done && <span className="absolute inset-0 animate-ping rounded-full bg-ink/20" />}
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.svg key="c" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, ease: "easeOut" }} />
          </motion.svg>
        ) : (
          <motion.span key="n" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}>{n}</motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/** Animated on/off switch. */
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative flex h-7 w-12 shrink-0 items-center rounded-full px-1 transition-colors duration-300 disabled:opacity-40 ${on ? "justify-end bg-ink" : "justify-start bg-neutral-200"}`}
    >
      <motion.span layout transition={{ type: "spring", stiffness: 700, damping: 35 }} className="h-5 w-5 rounded-full bg-white shadow-md" />
    </button>
  );
}

function randomSecret(): string {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

// ------------------------------------------------------------ setup steps
export function TelegramSetup(props: {
  tokenSet: boolean; cronSet: boolean; linked: boolean; user: string; bot: string;
  webhookError: string | null; webhookMismatch: boolean;
}) {
  const { tokenSet, cronSet, linked } = props;
  const steps = [
    { key: "bot", title: "Create your bot", done: tokenSet, icon: MessageCircle },
    { key: "cron", title: "Turn on the schedule", done: cronSet, icon: Clock },
    { key: "link", title: "Connect your Telegram", done: linked, icon: Send },
  ];
  const activeIdx = steps.findIndex((s) => !s.done);
  const [open, setOpen] = useState<string | null>(activeIdx >= 0 ? steps[activeIdx].key : null);
  useEffect(() => { if (activeIdx >= 0) setOpen(steps[activeIdx].key); }, [activeIdx]); // eslint-disable-line react-hooks/exhaustive-deps
  const doneCount = steps.filter((s) => s.done).length;
  const [secret, setSecret] = useState("");
  useEffect(() => setSecret(randomSecret()), []);

  return (
    <section className="card animate-fade-up">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="h2"><Zap className="h-4 w-4" /> Set up</h2>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={doneCount} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className={`chip ${doneCount === 3 ? "bg-emerald-600 text-white" : "bg-mist text-muted"}`}>
            {doneCount === 3 ? <><Check className="h-3 w-3" /> All set</> : `${doneCount}/3 done`}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-mist">
        <motion.div className="h-full rounded-full bg-emerald-600" initial={{ width: 0 }} animate={{ width: `${(doneCount / 3) * 100}%` }} transition={{ type: "spring", stiffness: 80, damping: 18 }} />
      </div>
      {linked && <div className="mb-4"><ConnectBox {...props} /></div>}
      <ol className="relative space-y-1">
        {steps.map((s, i) => {
          const isOpen = open === s.key;
          return (
            <li key={s.key} className="relative">
              {i < steps.length - 1 && (
                <span className="absolute left-4 top-9 h-[calc(100%-1.75rem)] w-0.5 -translate-x-1/2 overflow-hidden rounded bg-mist">
                  <motion.span className="block h-full w-full origin-top bg-emerald-600" initial={{ scaleY: 0 }} animate={{ scaleY: s.done ? 1 : 0 }} transition={{ duration: 0.6, ease: "easeOut" }} />
                </span>
              )}
              <button type="button" onClick={() => setOpen(isOpen ? null : s.key)} className="flex w-full items-center gap-3 rounded-xl p-1 text-left transition hover:bg-mist/60">
                <StepDot n={i + 1} done={s.done} active={i === activeIdx} />
                <span className="flex-1">
                  <span className={`block text-sm font-bold ${s.done ? "text-neutral-500" : ""}`}>{s.title}</span>
                  {s.done && <span className="block text-xs text-emerald-700">{s.key === "link" ? `Connected${props.user ? ` as ${props.user}` : ""}${props.bot ? ` · @${props.bot}` : ""}` : "Done"}</span>}
                </span>
                <motion.span animate={{ rotate: isOpen ? 90 : 0 }} className="text-neutral-300">›</motion.span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }} className="overflow-hidden">
                    <div className="pb-4 pl-12 pr-1 pt-2 text-sm text-neutral-700">
                      {s.key === "bot" && (
                        <div className="space-y-2.5">
                          <ol className="list-decimal space-y-1.5 ps-4">
                            <li>Open <a href="https://t.me/BotFather" target="_blank" rel="noreferrer" className="font-semibold text-ink underline decoration-brand/40 underline-offset-2">@BotFather</a> in Telegram and send <code className="rounded bg-mist px-1">/newbot</code>.</li>
                            <li>Give it a name (e.g. <i>Sahla Planner</i>) and a username that ends in <i>bot</i>.</li>
                            <li>Copy the token it sends you (looks like <code className="rounded bg-mist px-1">123456:ABC…</code>).</li>
                            <li>Vercel → your project → <b>Settings → Environment Variables</b> → add <CopyChip text="TELEGRAM_BOT_TOKEN" /> with that token → <b>Redeploy</b>.</li>
                          </ol>
                          <p className="flex items-start gap-1.5 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-800"><KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Keep the token secret: anyone who has it controls your bot. Never paste it in a chat.</p>
                        </div>
                      )}
                      {s.key === "cron" && (
                        <div className="space-y-2.5">
                          <p>Vercel sends the morning brief around <b>7–8 am</b> and the evening check-in around <b>8–9 pm</b> (Algeria time). The free plan runs each job once a day, somewhere inside that hour.</p>
                          <p>Add one more variable, <CopyChip text="CRON_SECRET" />, with any random text of 16+ characters (this one is fresh, just for you):</p>
                          {secret && <CopyChip text={secret} label={`${secret.slice(0, 18)}…`} />}
                          <p className="text-xs text-muted">Then redeploy. Vercel adds it to every scheduled call, so nobody else can trigger your briefs.</p>
                        </div>
                      )}
                      {s.key === "link" && (linked
                        ? <p>Connected. If the bot ever stops answering (for example after changing the app's address), press <b>Re-sync</b> above.</p>
                        : <ConnectBox {...props} />)}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// ------------------------------------------------------------ connect flow
type Waiting = { link: string; bot: string; code: string; until: number };

function ConnectBox({ tokenSet, linked, user, bot, webhookError, webhookMismatch }: { tokenSet: boolean; linked: boolean; user: string; bot: string; webhookError: string | null; webhookMismatch: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [left, setLeft] = useState(0);
  const btnRef = useRef<HTMLButtonElement>(null);

  const connect = (resync = false) => start(async () => {
    setError(""); setNote("");
    const r = await connectTelegramAction();
    if (!r.ok) return setError(r.error ?? "Something went wrong");
    if (resync) { setNote("Bot re-synced with this app ✓"); router.refresh(); return; }
    setWaiting({ link: r.link!, bot: r.bot!, code: r.code!, until: Date.now() + 15 * 60_000 });
  });

  // wait for /start in Telegram
  const poll = useCallback(async () => {
    const s = await telegramStatusAction();
    if (s.linked) {
      setWaiting(null);
      const r = btnRef.current?.getBoundingClientRect();
      celebrate(r ? { x: r.left + r.width / 2, y: r.top } : {});
      router.refresh();
    }
  }, [router]);
  useEffect(() => {
    if (!waiting) return;
    const id = setInterval(() => {
      const ms = waiting.until - Date.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms <= 0) { setWaiting(null); setError("The link expired. Press Connect again."); return; }
      void poll();
    }, 2000);
    setLeft(Math.ceil((waiting.until - Date.now()) / 1000));
    return () => clearInterval(id);
  }, [waiting, poll]);

  if (!tokenSet) return <p className="text-muted">Finish step 1 first: the app needs <b>TELEGRAM_BOT_TOKEN</b>.</p>;

  return (
    <div className="space-y-3">
      <AnimatePresence mode="wait" initial={false}>
        {linked && !waiting ? (
          <motion.div key="linked" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="flex flex-wrap items-center gap-3 rounded-2xl bg-emerald-50 p-3">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-base font-black text-white">
              {(user || "T").slice(0, 1).toUpperCase()}
              <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-emerald-50 bg-emerald-400" />
            </span>
            <span className="min-w-[9rem] flex-1">
              <span className="block font-bold text-emerald-900">Connected{user ? ` as ${user}` : ""}</span>
              {bot && <a href={`https://t.me/${bot}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-all text-xs text-emerald-700 underline-offset-2 hover:underline">@{bot} <ExternalLink className="h-3 w-3 shrink-0" /></a>}
            </span>
            <span className="flex w-full gap-2 sm:w-auto">
              <button type="button" onClick={() => connect(true)} disabled={pending} className="btn-ghost flex-1 py-1.5 text-xs sm:flex-none">
                <RefreshCw className={`h-3.5 w-3.5 ${pending ? "animate-spin" : ""}`} /> Re-sync
              </button>
              <button type="button" disabled={pending} className="btn-ghost flex-1 py-1.5 text-xs text-brand sm:flex-none"
                onClick={() => { if (window.confirm("Disconnect Telegram? Briefs stop until you connect again.")) start(async () => { await disconnectTelegramAction(); router.refresh(); }); }}>
                <Unplug className="h-3.5 w-3.5" /> Disconnect
              </button>
            </span>
          </motion.div>
        ) : waiting ? (
          <motion.div key="wait" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={spring} className="space-y-3 rounded-2xl border border-line bg-mist/50 p-4">
            <a href={waiting.link} target="_blank" rel="noreferrer" className="btn w-full justify-center py-3 text-[15px]">
              <Send className="h-4 w-4" /> Open @{waiting.bot} and press Start
            </a>
            <p className="text-center text-xs text-muted">or send this to the bot: <CopyChip text={`/start ${waiting.code}`} /></p>
            <div className="flex items-center justify-center gap-2 text-sm font-semibold">
              <span className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-ink" animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
                ))}
              </span>
              Waiting for you in Telegram
              <span className="tabular-nums text-muted">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>
            </div>
          </motion.div>
        ) : (
          <motion.div key="idle" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-2">
            <p>One tap links this planner to <b>your</b> Telegram account. Only that chat gets answers from the bot.</p>
            <motion.button ref={btnRef} whileTap={{ scale: 0.96 }} type="button" onClick={() => connect()} disabled={pending} className="btn">
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Connect Telegram
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(error || (linked && (webhookError || webhookMismatch))) && (
          <motion.p key={error || webhookError || "mismatch"} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: [0, -6, 6, -3, 3, 0] }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}
            className="flex items-start gap-1.5 rounded-xl bg-brand/10 p-2.5 text-xs font-medium text-brand">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error || (webhookMismatch ? "The bot points to another address. Press Re-sync." : `Telegram reported: ${webhookError}. Press Re-sync if it keeps happening.`)}
          </motion.p>
        )}
        {note && <motion.p key="note" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-xs font-semibold text-emerald-700">{note}</motion.p>}
      </AnimatePresence>
    </div>
  );
}

// ------------------------------------------------------------ schedule
function relTime(iso: string): string {
  if (!iso) return "never";
  const d = new Date(iso);
  const day = new Date(Date.parse(iso) + 3600_000).toISOString().slice(0, 10);
  const t = new Date(Date.now() + 3600_000).toISOString().slice(0, 10);
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Algiers" });
  if (day === t) return `today ${time}`;
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Algiers" })} ${time}`;
}

export function BriefSchedule({ morning, evening, lastMorning, lastEvening, ready }: { morning: boolean; evening: boolean; lastMorning: string; lastEvening: string; ready: boolean }) {
  const rows = [
    { kind: "morning" as const, icon: Sun, title: "Morning brief", when: "≈ 7–8 am", what: "Today's tasks (Sahla first), habits, Sahla numbers, goals behind", on: morning, last: lastMorning, tint: "bg-amber-100 text-amber-700" },
    { kind: "evening" as const, icon: Moon, title: "Evening check-in", when: "≈ 8–9 pm", what: "What you finished, habit buttons, tomorrow, a line for your log", on: evening, last: lastEvening, tint: "bg-indigo-100 text-indigo-700" },
  ];
  return (
    <section className="card animate-fade-up" style={{ animationDelay: "60ms" }}>
      <h2 className="h2 mb-3"><Clock className="h-4 w-4" /> Schedule</h2>
      <div className="space-y-2.5">
        {rows.map((r) => <ScheduleRow key={r.kind} {...r} ready={ready} />)}
      </div>
      {!ready && <p className="mt-3 text-xs text-muted">Connect Telegram to start receiving them. Switches are saved either way.</p>}
    </section>
  );
}

function ScheduleRow({ kind, icon: Icon, title, when, what, on, last, tint, ready }: {
  kind: "morning" | "evening"; icon: typeof Sun; title: string; when: string; what: string; on: boolean; last: string; tint: string; ready: boolean;
}) {
  const [value, setValue] = useState(on);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [, start] = useTransition();
  useEffect(() => setValue(on), [on]);
  const sendNow = async () => {
    setState("sending"); setMsg("");
    const r = await sendBriefNowAction(kind);
    if (r.sent) { setState("sent"); setTimeout(() => setState("idle"), 2200); }
    else { setState("error"); setMsg(r.error ?? r.skipped ?? "Not sent"); }
  };
  return (
    <motion.div layout className={`rounded-2xl border p-3 transition-colors ${value ? "border-line bg-paper" : "border-dashed border-line bg-mist/40"}`}>
      <div className="flex items-center gap-3">
        <motion.span animate={{ rotate: value ? 0 : -30, scale: value ? 1 : 0.9, opacity: value ? 1 : 0.5 }} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint}`}>
          <Icon className="h-5 w-5" />
        </motion.span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 text-sm font-bold">{title} <span className="chip bg-mist font-medium text-muted">{when}</span></p>
          <p className="truncate text-xs text-muted">{what}</p>
        </div>
        <Switch on={value} label={title} onChange={(v) => { setValue(v); start(() => setBriefAction(kind, v)); }} />
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted">
        <span>Last scheduled: <b className="font-semibold text-neutral-600">{relTime(last)}</b></span>
        <motion.button whileTap={{ scale: 0.94 }} type="button" disabled={!ready || state === "sending"} onClick={sendNow}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition disabled:opacity-40 ${state === "sent" ? "bg-emerald-600 text-white" : state === "error" ? "bg-brand/10 text-brand" : "bg-mist text-ink hover:bg-neutral-200"}`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={state} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="inline-flex items-center gap-1.5">
              {state === "sending" ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending…</>
                : state === "sent" ? <><Check className="h-3.5 w-3.5" /> Sent</>
                : state === "error" ? <><AlertTriangle className="h-3.5 w-3.5" /> Retry</>
                : <><Send className="h-3.5 w-3.5" /> Send now</>}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
      <AnimatePresence>{msg && <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-1.5 text-xs font-medium text-brand">{msg}</motion.p>}</AnimatePresence>
    </motion.div>
  );
}

// ------------------------------------------------------------ phone preview
export function PhonePreview({ morning, evening, bot, initialTab }: { morning: BriefView; evening: BriefView; bot: string; initialTab: "morning" | "evening" }) {
  const [tab, setTab] = useState<"morning" | "evening">(initialTab);
  const [typing, setTyping] = useState(true);
  const [pressed, setPressed] = useState<Record<string, boolean>>({});
  const brief = tab === "morning" ? morning : evening;
  useEffect(() => {
    setTyping(true);
    setPressed({});
    const id = setTimeout(() => setTyping(false), 650);
    return () => clearTimeout(id);
  }, [tab]);
  const time = tab === "morning" ? "07:12" : "20:24";

  return (
    <div className="lg:sticky lg:top-8">
      <div className="mb-3 flex items-center justify-between">
        <p className="label mb-0">Live preview</p>
        <div className="flex rounded-xl bg-mist p-1">
          {(["morning", "evening"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setTab(k)} className="relative rounded-lg px-3 py-1 text-xs font-semibold">
              {tab === k && <motion.span layoutId="tg-tab" className="absolute inset-0 rounded-lg bg-paper shadow-sm" transition={spring} />}
              <span className={`relative inline-flex items-center gap-1 ${tab === k ? "text-ink" : "text-muted"}`}>
                {k === "morning" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />} {k === "morning" ? "Morning" : "Evening"}
              </span>
            </button>
          ))}
        </div>
      </div>
      <motion.div initial={{ opacity: 0, y: 24, rotate: -1.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 120, damping: 18 }}
        className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[2.4rem] border-[9px] border-ink bg-ink shadow-lift">
        <div className="flex items-center gap-2.5 bg-paper px-4 pb-2.5 pt-3">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-ink text-sm font-black text-white">
            S<span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-brand" />
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-bold">{bot ? `@${bot}` : "Your planner bot"}</span>
            <span className="block text-[11px] text-muted">{typing ? <span className="text-sky-600">typing…</span> : "bot"}</span>
          </span>
        </div>
        <div className="h-[560px] overflow-y-auto px-3 py-4" style={{ background: "radial-gradient(circle at 1px 1px, rgba(10,10,10,.06) 1px, transparent 0) 0 0/18px 18px, #EEF1F4" }}>
          <AnimatePresence mode="wait">
            {typing ? (
              <motion.div key="typing" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="inline-flex origin-bottom-left gap-1 rounded-2xl rounded-bl-md bg-paper px-3.5 py-3 shadow-sm">
                {[0, 1, 2].map((i) => <motion.span key={i} className="h-2 w-2 rounded-full bg-neutral-400" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.12 }} />)}
              </motion.div>
            ) : (
              <motion.div key={tab} initial={{ opacity: 0, y: 18, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} transition={spring} className="origin-bottom-left">
                <div className="rounded-2xl rounded-bl-md bg-paper px-3.5 pb-1.5 pt-2.5 shadow-sm">
                  <div className="tg-html whitespace-pre-wrap break-words text-[13px] leading-[1.45] text-neutral-900" dangerouslySetInnerHTML={{ __html: brief.text }} />
                  <p className="mt-1 text-right text-[10px] text-neutral-400">{time}</p>
                </div>
                <div className="mt-1 space-y-1">
                  {brief.keyboard.map((row, ri) => (
                    <motion.div key={ri} className="flex gap-1" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + ri * 0.05 }}>
                      {row.map((b, bi) => {
                        const k = `${ri}-${bi}`;
                        const done = pressed[k];
                        const label = done && b.callback_data ? (b.text.startsWith("⬜") ? b.text.replace("⬜", "✅") : b.text.startsWith("✅") ? b.text.replace("✅", "⬜") : b.text.replace(/^✓/, "✅")) : b.text;
                        return (
                          <motion.button key={k} type="button" whileTap={{ scale: 0.95 }} onClick={() => b.callback_data && setPressed((p) => ({ ...p, [k]: !p[k] }))}
                            className={`flex min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-[12px] font-semibold backdrop-blur transition ${done ? "bg-emerald-600/90 text-white" : "bg-white/75 text-neutral-800 hover:bg-white"}`}
                            title={b.url ? "Opens the planner" : "In Telegram this updates your planner"}>
                            <span className="truncate">{label}</span>{b.url && <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />}
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
      <p className="mt-3 text-center text-xs text-muted">Built from your real data right now. Tap the buttons to try them (preview only).</p>
    </div>
  );
}
