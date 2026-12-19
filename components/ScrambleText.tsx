"use client";
import { useEffect, useRef, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+";

/** Text that decodes into place. Screen readers get the real text immediately. */
export default function ScrambleText({ text }: { text: string }) {
  const [shown, setShown] = useState(text);
  const prev = useRef<string | null>(null);

  useEffect(() => {
    if (prev.current === text) return;
    prev.current = text;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    const id = setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / 650);
      const reveal = Math.floor(p * text.length);
      setShown(
        text
          .split("")
          .map((ch, i) => (ch === " " || i < reveal ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(""),
      );
      if (p >= 1) {
        clearInterval(id);
        setShown(text);
      }
    }, 45);
    return () => clearInterval(id);
  }, [text]);

  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{text}</span>
    </>
  );
}
