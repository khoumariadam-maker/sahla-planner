"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { smooth } from "@/lib/motion";

type Opts = { undo?: () => unknown; error?: boolean };
type Item = Opts & { id: number; text: string };

/** Show a short message at the bottom of the screen, from anywhere: toast("Task added", { undo }). */
export function toast(text: string, opts: Opts = {}) {
  window.dispatchEvent(new CustomEvent("sp-toast", { detail: { text, ...opts } }));
}

/** The stack of toasts (mounted once, in Providers). Auto-hide after 4 s; swipe sideways to dismiss. */
export function ToastHost() {
  const [items, setItems] = useState<Item[]>([]);
  const next = useRef(1);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as Item;
      const id = next.current++;
      setItems((l) => [...l.slice(-2), { ...d, id }]);
      setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), d.undo ? 5000 : 3200);
    };
    window.addEventListener("sp-toast", on);
    return () => window.removeEventListener("sp-toast", on);
  }, []);
  const drop = (id: number) => setItems((l) => l.filter((x) => x.id !== id));
  return (
    <div className="toast-host pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+148px)] z-[70] flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
      <AnimatePresence initial={false}>
        {items.map((t) => (
          <motion.div key={t.id} layout
            initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
            transition={smooth}
            drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.6}
            onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 80) drop(t.id); }}
            className="pointer-events-auto flex min-h-[44px] max-w-[min(92vw,420px)] cursor-grab items-center gap-3 rounded-xl bg-ink py-2 pl-3.5 pr-2 text-sm text-white shadow-pop active:cursor-grabbing">
            {t.error ? <X className="h-4 w-4 shrink-0 text-brand" strokeWidth={2.6} /> : <Check className="h-4 w-4 shrink-0 text-white/70" strokeWidth={2.6} />}
            <span className="min-w-0 flex-1 truncate">{t.text}</span>
            {t.undo && (
              <button type="button" onClick={() => { drop(t.id); t.undo?.(); }}
                className="shrink-0 rounded-lg px-2.5 py-1 text-[13px] font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white">
                Undo
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

const TEXT: Record<string, string> = { saved: "Saved", deleted: "Deleted", logged: "Added to your log", added: "Added", review: "Review saved" };

/** Forms that redirect add ?t=saved etc.: show it once, then clean the address bar. */
export function ToastFromUrl() {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const t = params.get("t");
  useEffect(() => {
    if (!t) return;
    toast(TEXT[t] ?? "Done");
    const rest = new URLSearchParams(params.toString());
    rest.delete("t");
    const q = rest.toString();
    router.replace(q ? `${path}?${q}` : path, { scroll: false });
  }, [t, params, path, router]);
  return null;
}
