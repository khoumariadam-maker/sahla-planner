"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { snap } from "@/lib/motion";

/** Segmented control made of links; the white pill slides to the clicked tab at once. */
export function SegmentedLinks({ items, id }: { items: { href: string; label: string; active: boolean; count?: number }[]; id: string }) {
  const current = items.find((i) => i.active)?.href ?? items[0]?.href;
  const [sel, setSel] = useState(current);
  useEffect(() => setSel(current), [current]);
  return (
    <div className="flex gap-0.5 overflow-x-auto rounded-lg bg-black/[.045] p-0.5 [scrollbar-width:none]">
      {items.map((it) => {
        const on = sel === it.href;
        return (
          <Link key={it.href} href={it.href} scroll={false}
            onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) setSel(it.href); }}
            aria-current={on ? "page" : undefined}
            className={`relative whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-160 ${on ? "text-ink" : "text-neutral-500 hover:text-ink"}`}>
            {on && <motion.span layoutId={id} className="absolute inset-0 rounded-md bg-paper shadow-[0_1px_2px_rgba(10,10,10,.08)]" transition={snap} />}
            <span className="relative">{it.label}{it.count !== undefined && <span className="ms-1.5 tabular-nums text-neutral-400">{it.count}</span>}</span>
          </Link>
        );
      })}
    </div>
  );
}
