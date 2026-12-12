"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { motion } from "framer-motion";
import { settle } from "@/lib/motion";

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

/** Small spinner that takes the text colour. */
export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`animate-spin ${className}`} fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Submit button: while saving, the label fades out and a spinner takes its place (the button keeps its size). */
export function SubmitButton({ className = "btn", children }: { className?: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${className} relative`} disabled={pending} aria-busy={pending}>
      <span className={`inline-flex items-center gap-1.5 transition-opacity duration-160 ${pending ? "opacity-0" : "opacity-100"}`}>{children}</span>
      {pending && <span className="absolute inset-0 flex items-center justify-center"><Spinner /></span>}
    </button>
  );
}

/**
 * Number whose digits roll like an odometer: up from 0 the first time it comes on screen,
 * then to each new value. The server HTML shows the real number (no JavaScript needed to read it).
 */
export function RollingNumber({ value, className = "" }: { value: number | string; className?: string }) {
  const str = String(value);
  const chars = str.split("");
  const ref = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<"real" | "zero" | "live">("real");
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setPhase("zero"); // jump to 0 before the first paint after hydration…
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { requestAnimationFrame(() => setPhase("live")); io.disconnect(); } // …then roll up when seen
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <span ref={ref} className={`relative inline-block whitespace-nowrap tabular-nums ${className}`}>
      <span className="sr-only">{str}</span>
      <span className="invisible" aria-hidden>{str}</span>
      <span className="absolute inset-0 flex overflow-hidden" aria-hidden>
        {chars.map((ch, i) => {
          const key = chars.length - i; // keyed from the right: units stay units when a digit is added
          if (!/\d/.test(ch)) return <span key={`s${key}`} className="relative h-full">{ch}</span>;
          const d = phase === "zero" ? 0 : Number(ch);
          return (
            <span key={key} className="relative h-full">
              <span className="invisible">{ch}</span>
              <motion.span className="absolute inset-x-0 top-0 flex flex-col items-center" style={{ height: "1000%" }}
                initial={false} animate={{ y: `${-d * 10}%` }}
                transition={phase === "zero" ? { duration: 0 } : { ...settle, delay: Math.min(i, 4) * 0.04 }}>
                {Array.from({ length: 10 }, (_, n) => <span key={n} style={{ height: "10%", lineHeight: "inherit" }}>{n}</span>)}
              </motion.span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
/** Kept for older imports. */
export const CountUp = RollingNumber;
