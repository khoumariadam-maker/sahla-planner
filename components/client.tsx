"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { Check } from "lucide-react";
import { toggleDoneAction } from "@/app/actions";

/** A <select> that submits its form as soon as the value changes. */
export function AutoSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}

/** Submit button that asks for confirmation first (for deletions). */
export function ConfirmButton({ message, className, children }: { message: string; className?: string; children: React.ReactNode }) {
  return (
    <button type="submit" className={className} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}

export function SubmitButton({ className = "btn", children }: { className?: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? <span className="animate-pulse2">Saving…</span> : children}
    </button>
  );
}

/** Number that counts up from 0 when it appears. */
export function CountUp({ value, duration = 700 }: { value: number; duration?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(value);
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{n}</>;
}

/** Round checkbox: one click marks the task done (optimistic, with a little pop). */
export function DoneCheckbox({ id, done }: { id: string; done: boolean }) {
  const [checked, setChecked] = useState(done);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => setChecked(done), [done]);
  return (
    <button
      ref={ref}
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={checked ? "Mark as not done" : "Mark as done"}
      disabled={pending}
      onClick={() => {
        const next = !checked;
        setChecked(next);
        ref.current?.classList.remove("animate-pop");
        void ref.current?.offsetWidth;
        ref.current?.classList.add("animate-pop");
        start(() => toggleDoneAction(id, next));
      }}
      className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 transition duration-200 ${
        checked ? "border-ink bg-ink text-white" : "border-neutral-300 bg-paper text-transparent hover:border-ink hover:text-neutral-300"
      }`}
    >
      <Check className="h-3 w-3" strokeWidth={3.5} />
    </button>
  );
}
