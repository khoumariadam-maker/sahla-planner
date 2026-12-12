"use client";

import { createElement, useLayoutEffect, useRef, useState } from "react";

/**
 * A block that slides into place when it scrolls onto the screen (once).
 * The server HTML is always visible: only blocks that start below the fold are hidden, right before the first
 * paint after hydration (they are off screen, so nothing flashes). Rings, bars and chart lines inside restart
 * their CSS animation when the block arrives (see .reveal rules in globals.css).
 */
export function Reveal({ as = "div", className = "", children, ...rest }: {
  as?: "div" | "section" | "article" | "li" | "ul";
  className?: string;
  children?: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLElement>, "className" | "children">) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"shown" | "hidden" | "in">("shown");
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // already on screen
    setState("hidden");
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setState("in"); io.disconnect(); }
    }, { rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return createElement(as, { ...rest, ref, className: `reveal ${className}`, "data-reveal": state }, children);
}
