"use client";

import { useEffect, useRef } from "react";

/** Fire from anywhere: celebrate() */
export function celebrate(opts: { x?: number; y?: number; count?: number } = {}) {
  window.dispatchEvent(new CustomEvent("sp-confetti", { detail: opts }));
}

const COLORS = ["#E10600", "#0A0A0A", "#F5F5F5", "#737373", "#4F46E5", "#059669", "#D97706", "#7C3AED"];

type P = { x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; c: string; life: number; shape: 0 | 1 };

/** Lightweight canvas confetti (no library). Respects "reduce motion". */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let parts: P[] = [];
    let raf = 0;
    const resize = () => {
      canvas.width = window.innerWidth * devicePixelRatio;
      canvas.height = window.innerHeight * devicePixelRatio;
    };
    resize();
    window.addEventListener("resize", resize);
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts = parts.filter((p) => p.life > 0 && p.y < canvas.height + 40);
      for (const p of parts) {
        p.vy += 0.28 * devicePixelRatio;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.life -= 1;
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / 40);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        if (p.shape) ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
        else { ctx.beginPath(); ctx.arc(0, 0, p.r * 0.7, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }
      raf = parts.length ? requestAnimationFrame(tick) : 0;
    };
    const fire = (e: Event) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const d = (e as CustomEvent).detail ?? {};
      const x = (d.x ?? window.innerWidth / 2) * devicePixelRatio, y = (d.y ?? window.innerHeight / 3) * devicePixelRatio;
      const n = d.count ?? 140;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = (4 + Math.random() * 9) * devicePixelRatio;
        parts.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6 * devicePixelRatio, r: (3 + Math.random() * 4) * devicePixelRatio,
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: COLORS[i % COLORS.length], life: 90 + Math.random() * 60, shape: i % 2 ? 1 : 0,
        });
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("sp-confetti", fire);
    return () => {
      window.removeEventListener("sp-confetti", fire);
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[60] h-full w-full" aria-hidden />;
}
