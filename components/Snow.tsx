"use client";
import { useEffect, useRef } from "react";

/** Lightweight canvas snow. Skipped entirely when reduced motion is requested. */
export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0, h = 0, raf = 0;
    const count = window.innerWidth < 640 ? 36 : 70;
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random(), y: Math.random(),
      r: 0.8 + Math.random() * 2.2,
      v: 0.02 + Math.random() * 0.05,
      d: Math.random() * Math.PI * 2,
    }));

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    let last = performance.now();
    const frame = (t: number) => {
      const dt = Math.min(t - last, 50) / 1000;
      last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(235,246,255,0.65)";
      for (const f of flakes) {
        f.y += f.v * dt * 3;
        f.d += dt * 0.6;
        f.x += Math.sin(f.d) * 0.0004;
        if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
        ctx.beginPath();
        ctx.arc(f.x * w, f.y * h, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    document.addEventListener("visibilitychange", onVis);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 h-full w-full" />;
}
