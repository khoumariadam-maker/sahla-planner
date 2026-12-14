"use client";

import { useFormStatus } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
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
    <span className={`${className} inline-flex items-center justify-center`} aria-hidden>…</span>
  );
}

/** Submit button: while saving, the label fades out and a spinner takes its place (the button keeps its size). */
export function SubmitButton({ className = "btn", children }: { className?: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${className} relative`} disabled={pending} aria-busy={pending}>
      <span className={`inline-flex items-center gap-1 transition-opacity duration-160 ${pending ? "opacity-0" : "opacity-100"}`}>{children}</span>
      {pending && <span className="absolute inset-0 flex items-center justify-center"><Spinner /></span>}
    </button>
  );
}

/** Right-keyed digits keep their position through updates such as 99 to 100. */
export function RollingNumber({ value, className = "" }: { value: number | string; className?: string }) {
  const str = String(value);
  const reduce = useReducedMotion();
  return <span className={`inline-flex whitespace-nowrap tabular-nums ${className}`} aria-label={str}>
    <span className="sr-only">{str}</span>
    {str.split("").map((digit, i) => {
      const key = str.length - i;
      if (!/\d/.test(digit)) return <span key={key} aria-hidden>{digit}</span>;
      return <span className="relative inline-block overflow-hidden" key={key} aria-hidden>
        <span className="invisible">{digit}</span>
        <motion.span className="absolute inset-x-0 top-0 flex flex-col" initial={false}
          animate={{ y: `${-Number(digit) * 10}%` }} transition={reduce ? { type: false } : settle}>
          {Array.from({ length: 10 }, (_, n) => <span key={n}>{n}</span>)}
        </motion.span>
      </span>;
    })}
  </span>;
}
