"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, X } from "lucide-react";
import { EASE_OUT, smooth, snap } from "@/lib/motion";
import { Composer, type ComposerArea, type ComposerProject } from "./composer";

/** Open the "New task" sheet from anywhere. */
export function openNewTask() {
  window.dispatchEvent(new Event("sp-new-task"));
}

/** "New task" sheet: bottom sheet on phones (with a + button), centred card on desktop. Works on every page. */
export function NewTaskSheet({ projects, areas, areaId }: { projects: ComposerProject[]; areas: ComposerArea[]; areaId: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setOpen(true);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("sp-new-task", on);
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("sp-new-task", on); window.removeEventListener("keydown", key); };
  }, []);
  // while the sheet is open, toasts move to the top so they don't cover it
  useEffect(() => { document.documentElement.dataset.sheet = open ? "1" : ""; }, [open]);

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button key="fab" type="button" aria-label="New task" onClick={() => setOpen(true)}
            initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} whileTap={{ scale: 0.9 }} transition={snap}
            className="fixed bottom-[calc(env(safe-area-inset-bottom)+80px)] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white shadow-pop lg:hidden">
            <Plus className="h-6 w-6" strokeWidth={2.4} />
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.div key="sheet" className="fixed inset-0 z-50 flex items-end justify-center bg-ink/25 lg:items-start lg:pt-[14vh]"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.2, ease: EASE_OUT }}
            onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
            <motion.div role="dialog" aria-modal="true" aria-label="New task"
              className="w-full rounded-t-[22px] bg-paper p-4 pb-[calc(env(safe-area-inset-bottom)+16px)] shadow-pop lg:max-w-xl lg:rounded-2xl lg:p-5"
              initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0, transition: { duration: 0.15 } }} transition={smooth}
              drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.5 }}
              onDragEnd={(_, i) => { if (i.offset.y > 90 || i.velocity.y > 500) setOpen(false); }}>
              <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-neutral-200 lg:hidden" />
              <div className="mb-1 flex items-center justify-between">
                <p className="text-sm font-semibold">New task</p>
                <button type="button" onClick={() => setOpen(false)} className="icon-btn" aria-label="Close"><X className="h-4 w-4" /></button>
              </div>
              <Composer variant="sheet" projects={projects} areas={areas} areaId={areaId} autoFocus onDone={() => setOpen(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Sidebar button (desktop). */
export function NewTaskButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" onClick={openNewTask}
      className={`flex w-full items-center gap-2 rounded-lg bg-ink px-2.5 py-[7px] text-[13px] font-semibold text-white transition duration-160 hover:bg-neutral-800 active:scale-[.98] ${className}`}>
      <Plus className="h-4 w-4" strokeWidth={2.4} /> New task
      <span className="ms-auto rounded border border-white/20 px-1 font-mono text-[10px] font-medium text-white/60">N</span>
    </button>
  );
}
