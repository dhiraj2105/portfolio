"use client";

import { useEffect, useRef, useState } from "react";

const FROM = 800;
const TO = 300;
const DURATION = 2200;
const DELAY = 700;

/** Counts 800 → 300 ms once, in step with the signal field settling. */
export default function LatencyReadout() {
  const [value, setValue] = useState(FROM);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      queueMicrotask(() => setValue(TO));
      return;
    }

    let raf = 0;
    let t0 = 0;
    const ease = (t: number) => 1 - Math.pow(1 - t, 4);
    const step = (now: number) => {
      if (!t0) t0 = now;
      const t = Math.min((now - t0) / DURATION, 1);
      setValue(Math.round(FROM - (FROM - TO) * ease(t)));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    const timer = setTimeout(() => (raf = requestAnimationFrame(step)), DELAY);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, []);

  const pct = (value / FROM) * 100;
  const done = value === TO;

  return (
    <figure
      className="w-full max-w-sm rounded-2xl border border-line/80 bg-panel/60 p-5 backdrop-blur-md"
      aria-label="Average order-execution latency at Kimbly Labs went from 800 milliseconds to 300 milliseconds"
    >
      <figcaption className="text-sm text-slate">
        Average order execution, Kimbly Labs
      </figcaption>

      <div className="mt-3 flex items-baseline gap-2" aria-hidden>
        <span className={`num text-5xl font-medium transition-colors duration-700 ${done ? "text-amber" : "text-bone"}`}>
          {value}
        </span>
        <span className="num text-lg text-slate">ms</span>
      </div>

      <div className="mt-4 space-y-2" aria-hidden>
        <div className="h-1.5 overflow-hidden rounded-full bg-line/60">
          <div
            className="h-full rounded-full bg-gradient-to-r from-ion to-amber"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="num flex justify-between text-xs text-slate">
          <span>0</span>
          <span>was 800 ms</span>
        </div>
      </div>
    </figure>
  );
}
