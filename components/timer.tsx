"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Coffee, Pause, Play, RotateCcw, Target, Check } from "lucide-react";
import { logFocusAction } from "@/app/actions";

type Mode = "focus" | "break";
type State = { mode: Mode; endsAt: number | null; remaining: number; label: string; finished: boolean };
const LEN: Record<Mode, number> = { focus: 25 * 60, break: 5 * 60 };
const KEY = "sp_focus_timer";

function beep() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    [0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; g.gain.setValueAtTime(0.15, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2);
    });
  } catch { /* no audio */ }
}

/** Pomodoro focus timer. Survives navigation (localStorage). Logs finished sessions to the daily log. */
export function FocusTimer() {
  const [s, setS] = useState<State>({ mode: "focus", endsAt: null, remaining: LEN.focus, label: "", finished: false });
  const [, force] = useState(0);
  const [pending, start] = useTransition();
  const [logged, setLogged] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setS(JSON.parse(raw));
    } catch { /* ignore */ }
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
  }, [s]);
  useEffect(() => {
    if (!s.endsAt) return;
    const id = setInterval(() => {
      if (s.endsAt && Date.now() >= s.endsAt) {
        setS((x) => ({ ...x, endsAt: null, remaining: 0, finished: true }));
        beep();
      } else force((n) => n + 1);
    }, 250);
    return () => clearInterval(id);
  }, [s.endsAt]);

  const left = s.endsAt ? Math.max(0, Math.round((s.endsAt - Date.now()) / 1000)) : s.remaining;
  const total = LEN[s.mode];
  const pct = 1 - left / total;
  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  const R = 54, C = 2 * Math.PI * R;
  const running = !!s.endsAt;

  const setMode = (mode: Mode) => { setLogged(false); setS((x) => ({ ...x, mode, endsAt: null, remaining: LEN[mode], finished: false })); };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex gap-1 rounded-xl bg-mist p-1 text-xs font-semibold">
        {(["focus", "break"] as Mode[]).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${s.mode === m ? "bg-paper text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
            {m === "focus" ? <Target className="h-3.5 w-3.5" /> : <Coffee className="h-3.5 w-3.5" />} {m === "focus" ? "Focus 25" : "Break 5"}
          </button>
        ))}
      </div>
      <div className="relative">
        <svg width="140" height="140" viewBox="0 0 140 140" className="-rotate-90">
          <circle cx="70" cy="70" r={R} fill="none" stroke="#F0F0F0" strokeWidth="10" />
          <circle cx="70" cy="70" r={R} fill="none" stroke={s.mode === "focus" ? "#0A0A0A" : "#E10600"} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ transition: "stroke-dashoffset .3s linear" }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-black tabular-nums ${running ? "" : "text-neutral-800"}`}>{mm}:{ss}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">{s.finished ? "done!" : running ? s.mode : "ready"}</span>
        </div>
      </div>
      <input
        value={s.label}
        onChange={(e) => setS((x) => ({ ...x, label: e.target.value }))}
        placeholder="What are you focusing on?"
        className="input py-1.5 text-center text-xs"
        dir="auto"
      />
      <div className="flex gap-2">
        {running ? (
          <button className="btn" onClick={() => setS((x) => ({ ...x, endsAt: null, remaining: left }))}><Pause className="h-4 w-4" /> Pause</button>
        ) : (
          <button className="btn" disabled={left === 0} onClick={() => { setLogged(false); setS((x) => ({ ...x, endsAt: Date.now() + left * 1000, finished: false })); }}>
            <Play className="h-4 w-4" /> {left < total && left > 0 ? "Resume" : "Start"}
          </button>
        )}
        <button className="btn-ghost" aria-label="Reset" onClick={() => setMode(s.mode)}><RotateCcw className="h-4 w-4" /></button>
      </div>
      {s.finished && s.mode === "focus" && (
        <button
          className="btn-red animate-scale-in"
          disabled={pending || logged}
          onClick={() => start(async () => {
            await logFocusAction(`Focus session (25 min)${s.label ? `: ${s.label}` : ""}`);
            setLogged(true);
          })}
        >
          {logged ? <><Check className="h-4 w-4" /> Logged</> : "Log this session"}
        </button>
      )}
    </div>
  );
}
