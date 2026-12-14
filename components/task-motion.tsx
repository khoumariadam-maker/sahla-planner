"use client";

import { animate, AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLayoutEffect, useRef } from "react";
import { smooth, fade } from "@/lib/motion";

// Only rows created by the current composer may travel. Filtering never replays an entrance.
const origins = new Map<string, { title: string; top: number; time: number }>();
export function rememberComposer(title: string, form: HTMLElement | null) {
  const id = crypto.randomUUID();
  if (form) origins.set(id, { title, top: form.getBoundingClientRect().top, time: performance.now() });
  const forget = () => { origins.delete(id); };
  window.setTimeout(forget, 15000);
  return forget;
}

export function useTaskOrigin(title: string) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row) return;
    const match = Array.from(origins).find(([, item]) => item.title === title);
    if (!match) return;
    origins.delete(match[0]);
    const delta = match[1].top - row.getBoundingClientRect().top;
    if (reduced || !delta || Math.abs(delta) > innerHeight) return;
    const animation = animate(row, { y: [delta, 0] }, smooth);
    return () => animation.stop();
  }, [title, reduced]);
  return ref;
}

// Keep the last group mounted through its exit even when server data drops it.
export function TaskGroups({ children }: { children: React.ReactNode }) {
  return <div className="relative space-y-4"><AnimatePresence initial={false} mode="sync">
    {children}
  </AnimatePresence></div>;
}
export function TaskGroup({ children }: { children: React.ReactNode }) {
  return <motion.section className="card pb-3" layout="position" initial={{ opacity: 0 }}
    animate={{ opacity: 1 }} exit={{ opacity: 0, x: -12 }}
    transition={{ ...smooth, opacity: fade }}>{children}</motion.section>;
}
