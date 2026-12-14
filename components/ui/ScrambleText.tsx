"use client";

import { useEffect, useRef } from "react";

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const DIGIT = "0123456789";

// Same case/class as the real character, so proportional fonts barely reflow.
function glyphFor(c: string) {
  const set = c >= "A" && c <= "Z" ? UPPER : c >= "a" && c <= "z" ? LOWER : c >= "0" && c <= "9" ? DIGIT : null;
  return set ? set[(Math.random() * set.length) | 0] : c;
}

type Props = {
  text: string;
  /** "view": once, when it scrolls into view. "hover": each time the nearest link/button is hovered. */
  trigger?: "view" | "hover";
  /** ms for the scramble window to sweep the whole string. */
  duration?: number;
  className?: string;
};

/*
 * Subtle decode effect: the real text is rendered (SSR, crawlers, no-JS), and
 * while it plays a short window of random glyphs sweeps left to right ahead of
 * the settled characters. Writes textContent directly (no re-render per
 * frame), runs only for `duration`, and never under prefers-reduced-motion.
 */
export default function ScrambleText({ text, trigger = "view", duration = 900, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const WINDOW = 5;
    const STEP = 45; // ms between glyph changes; calmer than every frame
    let raf = 0;
    let running = false;

    const play = () => {
      if (running) return;
      running = true;
      const start = performance.now();
      let lastStep = -1;
      const tick = (now: number) => {
        const t = now - start;
        const step = Math.floor(t / STEP);
        if (step !== lastStep) {
          lastStep = step;
          const cursor = Math.floor((t / duration) * (text.length + WINDOW)) - WINDOW;
          let out = "";
          for (let i = 0; i < text.length; i++) {
            out += i >= cursor && i < cursor + WINDOW ? glyphFor(text[i]) : text[i];
          }
          el.textContent = out;
        }
        if (t < duration) {
          raf = requestAnimationFrame(tick);
        } else {
          el.textContent = text;
          running = false;
        }
      };
      raf = requestAnimationFrame(tick);
    };

    let cleanup: () => void;
    if (trigger === "hover") {
      const host = el.closest<HTMLElement>("a, button") ?? el;
      host.addEventListener("pointerenter", play);
      host.addEventListener("focus", play);
      cleanup = () => {
        host.removeEventListener("pointerenter", play);
        host.removeEventListener("focus", play);
      };
    } else {
      const io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            io.disconnect();
            play();
          }
        },
        { threshold: 0.6 },
      );
      io.observe(el);
      cleanup = () => io.disconnect();
    }

    return () => {
      cleanup();
      cancelAnimationFrame(raf);
      el.textContent = text;
    };
  }, [text, trigger, duration]);

  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  );
}
