"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { saveSessionAction } from "@/app/actions";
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
        setS(done);
        beep();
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
    start: () => setS((x) => ({ ...x, endsAt: Date.now() + (x.remaining > 0 ? x.remaining : x.total) * 1000, finished: false, saved: false })),
    pause: () => setS((x) => ({ ...x, endsAt: null, remaining: x.endsAt ? Math.max(0, Math.round((x.endsAt - Date.now()) / 1000)) : x.remaining })),
    reset: (mode, minutes) => setS((x) => {
      const m = mode ?? x.mode;
      const secs = (minutes ?? (m === "focus" ? focusMinutes : breakMinutes)) * 60;
      return { ...x, mode: m, endsAt: null, remaining: secs, total: secs, finished: false, saved: false };
    }),
    set: (patch) => setS((x) => ({ ...x, ...patch })),
    stopAndSave: () => {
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
