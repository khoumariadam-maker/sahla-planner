"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sheet, anchorSheet } from "./sheet";
import { Plus } from "lucide-react";
import { fade } from "@/lib/motion";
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

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button key="fab" type="button" aria-label="New task" onClick={e => { anchorSheet(e.currentTarget); setOpen(true); }}
            initial={false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade}
            className="fixed bottom-[calc(env(safe-area-inset-bottom)+80px)] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white shadow-pop lg:hidden">
            <Plus className="h-6 w-6" strokeWidth={2.4} />
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <Sheet title="New task" close={() => setOpen(false)}>
            <Composer variant="sheet" projects={projects} areas={areas} areaId={areaId} autoFocus onDone={() => setOpen(false)} />
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}

/** Sidebar button (desktop). */
export function NewTaskButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" onClick={e => { anchorSheet(e.currentTarget); openNewTask(); }}
      className={`flex w-full items-center gap-2 rounded-lg bg-ink px-2 py-[7px] text-xs font-semibold text-white hover:bg-neutral-800 ${className}`}>
      <Plus className="h-4 w-4" strokeWidth={2.4} /> New task
      <span className="ms-auto rounded border border-white/20 px-1 font-mono text-xs font-medium text-white/60">N</span>
    </button>
  );
}
