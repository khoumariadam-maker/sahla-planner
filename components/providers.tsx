"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { TimerProvider } from "./timer-context";
import { Confetti } from "./confetti";
import { ToastFromUrl, ToastHost } from "./toast";

export function Providers({ children, focusMinutes, breakMinutes, defaultArea }: { children: React.ReactNode; focusMinutes: number; breakMinutes: number; defaultArea: string }) {
  const router = useRouter();
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    // the service worker (install, offline page, notifications); not in `next dev`, where it would fight hot reload
    if (process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
    // messages from notifications: open a page inside the running app, or refresh after a button was used
    const onMsg = (e: MessageEvent) => {
      const d = e.data as { type?: string; url?: string } | null;
      if (d?.type === "sp-open" && d.url?.startsWith("/")) router.push(d.url);
      if (d?.type === "sp-refresh") router.refresh();
    };
    navigator.serviceWorker.addEventListener("message", onMsg);
    return () => navigator.serviceWorker.removeEventListener("message", onMsg);
  }, [router]);
  return (
    <MotionConfig reducedMotion="user">
      <TimerProvider focusMinutes={focusMinutes} breakMinutes={breakMinutes} defaultArea={defaultArea}>
        {children}
        <Confetti />
        <ToastHost />
        <Suspense fallback={null}><ToastFromUrl /></Suspense>
      </TimerProvider>
    </MotionConfig>
  );
}
