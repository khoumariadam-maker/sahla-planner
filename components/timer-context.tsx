"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { cancelTimerAction, saveSessionAction, scheduleTimerAction } from "@/app/actions";
import { showLocal } from "@/lib/push-client";
import { timerText } from "@/lib/notify-text";
import { celebrate } from "./confetti";

export type Mode = "focus" | "break";
export type TimerState = {
  mode: Mode;
  endsAt: number | null; // running when set
  remaining: number; // seconds, when paused
  total: number; // seconds of the current run
  areaId: string;
  taskId: string;
  label: string;
  finished: boolean;
  saved: boolean;
};
type Ctx = {
  s: TimerState;
  left: number;
  running: boolean;
  start: () => void;
  pause: () => void;
  reset: (mode?: Mode, minutes?: number) => void;
  set: (patch: Partial<TimerState>) => void;
  stopAndSave: () => void;
  defaults: { focus: number; break: number };
};
const TimerCtx = createContext<Ctx | null>(null);
const KEY = "sp_focus_timer_v2";

const canNotify = () => typeof Notification !== "undefined" && Notification.permission === "granted";
/** Phone notification for the end of a session is handled by the server (works with the screen off); these keep it in sync. */
const scheduleEnd = (endsAt: number, s: { mode: Mode; total: number; areaId: string }) => {
  if (canNotify()) scheduleTimerAction({ endsAt, mode: s.mode, minutes: s.total / 60, areaId: s.areaId }).catch(() => {});
};
const cancelEnd = () => { if (canNotify()) cancelTimerAction().catch(() => {}); };

function beep() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    [0, 0.22, 0.44].forEach((t, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = [660, 880, 1100][i];
      g.gain.setValueAtTime(0.14, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.2);
    });
  } catch { /* no audio */ }
}

/** One focus timer for the whole app (keeps running across pages, saves sessions per area automatically). */
export function TimerProvider({ children, focusMinutes, breakMinutes, defaultArea }: { children: React.ReactNode; focusMinutes: number; breakMinutes: number; defaultArea: string }) {
  const init: TimerState = {
    mode: "focus", endsAt: null, remaining: focusMinutes * 60, total: focusMinutes * 60, areaId: defaultArea, taskId: "", label: "", finished: false, saved: false,
  };
  const [s, setS] = useState<TimerState>(init);
  const [, tick] = useState(0);
  const loaded = useRef(false);
  const saving = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setS({ ...init, ...JSON.parse(raw) });
    } catch { /* ignore */ }
    loaded.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (loaded.current) try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
  }, [s]);

  const save = useCallback((minutes: number, st: TimerState) => {
    if (saving.current || minutes < 1) return;
    saving.current = true;
    saveSessionAction({ areaId: st.areaId, taskId: st.taskId || null, label: st.label, minutes, log: true })
      .then(() => setS((x) => ({ ...x, saved: true })))
      .finally(() => { saving.current = false; });
  }, []);

  useEffect(() => {
    if (!s.endsAt) return;
    const id = setInterval(() => {
      if (s.endsAt && Date.now() >= s.endsAt) {
        const done = { ...s, endsAt: null, remaining: 0, finished: true };
        const onTime = Date.now() - s.endsAt < 5000; // false when the phone was asleep: the server already notified
        setS(done);
        beep();
        cancelEnd();
        if (onTime && document.visibilityState === "hidden" && canNotify()) {
          const t = timerText(s.mode, Math.round(s.total / 60), "");
          showLocal(t.title, t.body, "/today", "timer").catch(() => {});
        }
        if (s.mode === "focus") {
          celebrate({ count: 90 });
          save(Math.round(s.total / 60), done);
        }
      } else tick((n) => n + 1);
    }, 250);
    return () => clearInterval(id);
  }, [s, save]);

  const left = s.endsAt ? Math.max(0, Math.round((s.endsAt - Date.now()) / 1000)) : s.remaining;
  const value: Ctx = {
    s, left, running: !!s.endsAt,
    defaults: { focus: focusMinutes, break: breakMinutes },
    start: () => {
      const endsAt = Date.now() + (s.remaining > 0 ? s.remaining : s.total) * 1000;
      setS((x) => ({ ...x, endsAt, finished: false, saved: false }));
      scheduleEnd(endsAt, s);
    },
    pause: () => {
      if (s.endsAt) cancelEnd();
      setS((x) => ({ ...x, endsAt: null, remaining: x.endsAt ? Math.max(0, Math.round((x.endsAt - Date.now()) / 1000)) : x.remaining }));
    },
    reset: (mode, minutes) => { if (s.endsAt) cancelEnd(); setS((x) => {
      const m = mode ?? x.mode;
      const secs = (minutes ?? (m === "focus" ? focusMinutes : breakMinutes)) * 60;
      return { ...x, mode: m, endsAt: null, remaining: secs, total: secs, finished: false, saved: false };
    }); },
    set: (patch) => setS((x) => ({ ...x, ...patch })),
    stopAndSave: () => {
      if (s.endsAt) cancelEnd();
      const elapsed = Math.round((s.total - left) / 60);
      const st = { ...s, endsAt: null, remaining: s.total, finished: false };
      setS(st);
      if (s.mode === "focus") save(elapsed, st);
    },
  };
  return <TimerCtx.Provider value={value}>{children}</TimerCtx.Provider>;
}

export function useTimer() {
  const c = useContext(TimerCtx);
  if (!c) throw new Error("useTimer outside TimerProvider");
  return c;
}
