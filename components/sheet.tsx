"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { motion, useDragControls, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { fade, smooth } from "@/lib/motion";

let anchor: { x: number; y: number; at: number } | undefined;
export function anchorSheet(el: Element | null) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  anchor = { x: r.left + r.width / 2, y: r.top + r.height / 2, at: performance.now() };
}

/** Drag only from the header so long forms and the Android keyboard remain usable. */
export function Sheet({ title, close, children }: {
  title: string; close: () => void; children: React.ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const controls = useDragControls();
  const reduce = useReducedMotion();
  const [source] = useState(() => anchor && performance.now() - anchor.at < 2000 ? anchor : undefined);
  useLayoutEffect(() => {
    const previous = document.activeElement;
    const saved = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.dataset.sheet = "1";
    const el = panel.current!;
    (el.querySelector<HTMLElement>("#composer-sheet-input") ?? el).focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = saved;
      delete document.documentElement.dataset.sheet;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  const from = source && typeof window !== "undefined"
    ? { x: (source.x - innerWidth / 2) * .16, y: (source.y - innerHeight * (innerWidth < 1024 ? .8 : .5)) * .25 }
    : { x: 0, y: 24 };
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/25 lg:items-center"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade}
      onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <motion.div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className="flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-paper pb-[env(safe-area-inset-bottom)] outline-none focus-visible:outline-none lg:max-w-xl lg:rounded-2xl"
        initial={{ ...from, scale: .98 }} animate={{ x: 0, y: 0, scale: 1 }} exit={{ y: 24 }} transition={smooth}
        onKeyDown={e => {
          if (e.key === "Escape") { e.stopPropagation(); close(); }
          if (e.key !== "Tab") return;
          const focusable = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("button:enabled, input:enabled, select, textarea, summary, a[href]")).filter(x => x.tabIndex >= 0 && x.getClientRects().length);
          const first = focusable[0], last = focusable.at(-1);
          if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
            e.preventDefault(); last?.focus();
          } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
        }}
        drag="y" dragListener={false} dragControls={controls} dragMomentum={false}
        dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: reduce ? 0 : .65 }}
        onDragEnd={(_, info) => { if (info.offset.y > 80 || info.velocity.y > 500) close(); }}>
        <div className="relative flex min-h-14 touch-none items-center justify-between px-4 pt-2"
          onPointerDown={e => { if (!(e.target as Element).closest("button")) controls.start(e); }}>
          <span className="absolute inset-x-0 top-2 mx-auto h-1 w-9 rounded-full bg-neutral-200 lg:hidden" />
          <h2 className="h2">{title}</h2>
          <button type="button" onClick={close} className="icon-btn" aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
      </motion.div>
    </motion.div>
  );
}
