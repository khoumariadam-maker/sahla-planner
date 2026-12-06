"use client";

import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { TimerProvider } from "./timer-context";
import { Confetti } from "./confetti";

export function Providers({ children, focusMinutes, breakMinutes, defaultArea }: { children: React.ReactNode; focusMinutes: number; breakMinutes: number; defaultArea: string }) {
  useEffect(() => {
    if ("serviceWorker" in navigator && location.hostname !== "localhost") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <TimerProvider focusMinutes={focusMinutes} breakMinutes={breakMinutes} defaultArea={defaultArea}>
        {children}
        <Confetti />
      </TimerProvider>
    </MotionConfig>
  );
}
