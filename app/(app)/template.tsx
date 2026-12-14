"use client";

import { useLayoutEffect } from "react";
import { fade } from "@/lib/motion";

export default function Template({ children }: { children: React.ReactNode }) {
  useLayoutEffect(() => {
    document.documentElement.style.setProperty("--page-time", `${fade.duration! * 1000}ms`);
    window.dispatchEvent(new Event("planner-page"));
    if (!document.startViewTransition) return;

    let active: ViewTransition | undefined;
    let finish: (() => void) | undefined;
    function navigate(e: MouseEvent) {
      if (e.button || e.metaKey || e.altKey || e.shiftKey || e.ctrlKey || e.defaultPrevented) return;
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin ||
          a.pathname === location.pathname || a.hasAttribute("data-task")) return;
      active?.skipTransition();
      finish?.();
      // Let Next handle the link, including focus, scroll and prefetch.
      const ready = new Promise<void>((resolve) => {
        const timeout = window.setTimeout(done, 120);
        function done() {
          window.clearTimeout(timeout);
          window.removeEventListener("planner-page", done);
          resolve();
        }
        finish = done;
        window.addEventListener("planner-page", done);
      });
      active = document.startViewTransition(() => ready);
      active.ready.catch(() => {});
    }
    document.addEventListener("click", navigate, true);
    return () => document.removeEventListener("click", navigate, true);
  }, []);
  return <div className="page-in">{children}</div>;
}
