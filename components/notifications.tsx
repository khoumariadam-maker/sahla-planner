"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BellOff, BellRing, Check, Copy, Smartphone, Trash2 } from "lucide-react";
import { removeDeviceAction, setNotifyAction, testPushAction } from "@/app/actions";
import { deviceLabel, isInstalled, pushState, turnOff, turnOn, type PushState } from "@/lib/push-client";
import { EASE_OUT, snap } from "@/lib/motion";
import { Spinner } from "./client";

// ------------------------------------------------------------ small parts
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`relative flex h-6 w-10 shrink-0 items-center rounded-full px-0.5 transition-colors duration-160 disabled:opacity-40 ${on ? "justify-end bg-ink" : "justify-start bg-neutral-200"}`}>
      <motion.span layout transition={snap} className="h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.2)]" />
    </button>
  );
}

export function CopyChip({ text, label }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" onClick={() => { navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1400); }); }}
      className="group inline-flex max-w-full items-center gap-1.5 rounded-md bg-mist px-2 py-1 text-left font-mono text-[12px] text-ink ring-1 ring-inset ring-line transition-colors hover:bg-neutral-200/70"
      title="Copy">
      <span className="min-w-0 break-all">{label ?? text}</span>
      {ok ? <Check className="h-3.5 w-3.5 shrink-0" /> : <Copy className="h-3.5 w-3.5 shrink-0 text-neutral-400 group-hover:text-ink" />}
    </button>
  );
}

// ------------------------------------------------------------ this phone
export function PhoneCard({ publicKey, devices }: { publicKey: string; devices: number }) {
  const [state, setState] = useState<PushState | "loading">("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [installed, setInstalled] = useState(true);
  const router = useRouter();
  useEffect(() => { setInstalled(isInstalled()); pushState().then(setState).catch(() => setState("unsupported")); }, []);
  const flash = (ok: boolean, text: string) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 4000); };

  async function on() {
    setBusy(true);
    try {
      const s = await turnOn(publicKey);
      setState(s);
      if (s === "on") { router.refresh(); const r = await testPushAction(); flash(r.sent > 0, r.sent ? "Turned on. A test notification is on its way." : "Turned on, but the test could not be delivered. Try “Send a test”."); }
    } catch (e) { flash(false, (e as Error).message); }
    setBusy(false);
  }
  async function off() {
    setBusy(true);
    setState(await turnOff().catch(() => "off" as const));
    router.refresh();
    setBusy(false);
  }
  async function test() {
    setBusy(true);
    try {
      const r = await testPushAction();
      flash(r.sent > 0, r.sent ? `Sent to ${r.sent} phone${r.sent > 1 ? "s" : ""}. It should appear in a few seconds.` : r.devices ? "The push service refused it. Turn notifications off and on again." : "No phone registered yet.");
    } catch (e) { flash(false, (e as Error).message); }
    setBusy(false);
  }

  return (
    <section className="card">
      <div className="flex items-start gap-4">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-240 ${state === "on" ? "bg-ink text-white" : "bg-mist text-neutral-500"}`}>
          {state === "on" ? <BellRing className="h-5 w-5" /> : state === "denied" ? <BellOff className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={state} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18, ease: EASE_OUT }}>
              {state === "loading" && <div className="skeleton h-10 w-full" />}
              {state === "unsupported" && (
                <>
                  <h2 className="h2">This browser can’t receive notifications</h2>
                  <p className="mt-1 text-sm text-muted">Open the planner in Chrome on your phone (or from the app icon you installed with Chrome).</p>
                </>
              )}
              {state === "denied" && (
                <>
                  <h2 className="h2">Notifications are blocked</h2>
                  <p className="mt-1 text-sm text-muted">On your phone: <b className="font-medium text-ink">Settings → Apps → Sahla Planner → Notifications → Allow</b> (or Chrome → Site settings → Notifications). Then reload this page.</p>
                </>
              )}
              {state === "off" && (
                <>
                  <h2 className="h2">Turn on notifications for this phone</h2>
                  <p className="mt-1 text-sm text-muted">Chrome will ask for permission. You can change what you get below at any time.</p>
                  {!installed && <p className="mt-2 text-xs text-muted">Tip: open the planner from its app icon, so tapping a notification opens the app.</p>}
                </>
              )}
              {state === "on" && (
                <>
                  <h2 className="h2">On for this phone</h2>
                  <p className="mt-1 text-sm text-muted">{deviceLabel()}{devices > 1 ? ` · ${devices} phones in total` : ""}</p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {state === "off" && <button className="btn" disabled={busy} onClick={on}>{busy ? <Spinner /> : <BellRing className="h-4 w-4" />} Turn on</button>}
            {state === "on" && (
              <>
                <button className="btn" disabled={busy} onClick={test}>{busy ? <Spinner /> : null} Send a test</button>
                <button className="btn-ghost" disabled={busy} onClick={off}>Turn off on this phone</button>
              </>
            )}
          </div>
          <AnimatePresence>
            {msg && (
              <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2, ease: EASE_OUT }}
                className={`overflow-hidden pt-3 text-sm font-medium ${msg.ok ? "text-ink" : "text-brand"}`} role="status">{msg.text}</motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------ settings rows
export function NotifyRow({ title, desc, switchKey, on, timeKey, time, hint }: {
  title: string; desc: string; switchKey: string; on: boolean; timeKey?: string; time?: string; hint?: string;
}) {
  const [v, setV] = useState(on);
  const [t, setT] = useState(time ?? "");
  const [saved, setSaved] = useState(false);
  const [, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const done = () => { setSaved(true); setTimeout(() => setSaved(false), 1200); };
  const save = (key: string, value: boolean | string) => start(async () => { const r = await setNotifyAction(key, value); if (r.ok) done(); });
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-[200px] flex-1">
        <p className="flex items-center gap-2 text-sm font-medium">
          {title}
          <AnimatePresence>{saved && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-0.5 text-[11px] font-normal text-muted"><Check className="h-3 w-3" /> saved</motion.span>}</AnimatePresence>
        </p>
        <p className="text-xs text-muted">{desc}</p>
        {hint && <p className="mt-0.5 text-[11px] text-neutral-400">{hint}</p>}
      </div>
      {timeKey && (
        <input type="time" value={t} disabled={!v} aria-label={`${title} time`}
          onChange={(e) => {
            const x = e.target.value;
            setT(x);
            clearTimeout(timer.current);
            if (/^\d{2}:\d{2}$/.test(x)) timer.current = setTimeout(() => save(timeKey, x), 500);
          }}
          className="input w-[8.5rem] py-1.5 tabular-nums disabled:opacity-40" />
      )}
      <Switch on={v} label={title} onChange={(x) => { setV(x); save(switchKey, x); }} />
    </div>
  );
}

// ------------------------------------------------------------ phones list
export function DeviceRow({ id, label, added, lastOk }: { id: string; label: string; added: string; lastOk: string }) {
  const [pending, start] = useTransition();
  return (
    <li className={`flex items-center gap-3 py-2.5 text-sm transition-opacity ${pending ? "opacity-40" : ""}`}>
      <Smartphone className="h-4 w-4 shrink-0 text-neutral-400" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        <span className="block text-xs text-muted">Added {added}{lastOk ? ` · last delivered ${lastOk}` : ""}</span>
      </span>
      <button className="icon-btn hover:text-brand" aria-label="Remove this phone" title="Remove" disabled={pending}
        onClick={() => { if (window.confirm("Stop sending notifications to this phone?")) start(() => removeDeviceAction(id)); }}>
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}

// ------------------------------------------------------------ CRON_SECRET helper
export function SecretMaker() {
  const [v, setV] = useState("");
  useEffect(() => {
    const b = new Uint8Array(24);
    crypto.getRandomValues(b);
    setV(Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(""));
  }, []);
  return v ? <CopyChip text={v} /> : null;
}

// ------------------------------------------------------------ preview
export type PreviewItem = { key: string; title: string; body: string; actions?: string[]; when: string; on: boolean };

/** Android-style notification shade built from the real messages. */
export function AndroidPreview({ items, now }: { items: PreviewItem[]; now: string }) {
  return (
    <div className="lg:sticky lg:top-8">
      <p className="label mb-2 px-1">Preview, from your data now</p>
      <div className="rounded-[28px] bg-[#EDEDED] p-2.5">
        <div className="mb-2 flex items-center justify-between px-3 pt-1 text-[11px] font-medium text-neutral-500">
          <span>Notifications</span><span className="tabular-nums">{now}</span>
        </div>
        <ul className="space-y-1.5">
          {items.map((n, i) => (
            <motion.li key={n.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: n.on ? 1 : 0.4, y: 0 }} transition={{ ...snap, delay: 0.05 + i * 0.05 }}
              className="rounded-[20px] bg-white px-4 py-3">
              <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                <span className="relative flex h-4 w-4 items-center justify-center rounded-full bg-ink text-[8px] font-black text-white">S<span className="absolute right-[2px] top-[2px] h-[3px] w-[3px] rounded-full bg-brand" /></span>
                Sahla Planner <span className="text-neutral-300">·</span> {n.when}{!n.on && <span className="ms-auto text-neutral-400">off</span>}
              </div>
              <p className="mt-1.5 text-[13.5px] font-semibold leading-snug text-ink" dir="auto">{n.title}</p>
              <p className="mt-0.5 whitespace-pre-line text-[13px] leading-snug text-neutral-600" dir="auto">{n.body}</p>
              {n.actions?.length ? (
                <div className="mt-2 flex gap-4">
                  {n.actions.map((a) => <span key={a} className="text-[12.5px] font-semibold text-[#1A5FB4]">{a}</span>)}
                </div>
              ) : null}
            </motion.li>
          ))}
        </ul>
      </div>
      <p className="mt-2 px-1 text-[11px] leading-relaxed text-muted">Buttons work from the notification itself: “Done” and “✓ habit” update the planner without opening it.</p>
    </div>
  );
}
