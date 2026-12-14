"use client";

import { useEffect } from "react";

/*
 * Pointer-driven micro-interactions, by event delegation (like CustomCursor),
 * so elements rendered later still react. Styles live in globals.css.
 *
 *  - [data-magnetic="0.3"]   drifts toward the pointer by that fraction of the
 *                            pointer's offset (default 0.3), capped by
 *                            data-magnetic-max px (default 8), then springs back
 *  - [data-tilt]             tilts a few degrees toward the pointer
 *
 * Mouse only, and nothing at all under prefers-reduced-motion. Work happens in
 * at most one rAF per pointer move, and only while over such an element.
 */
export default function Interactions() {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;

    let magnet: HTMLElement | null = null;
    let tilt: HTMLElement | null = null;
    let raf = 0;
    let px = 0;
    let py = 0;

    const releaseMagnet = (el: HTMLElement) => {
      el.removeAttribute("data-magnet-on");
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    };
    const releaseTilt = (el: HTMLElement) => {
      el.removeAttribute("data-tilt-on");
      el.style.removeProperty("--tx");
      el.style.removeProperty("--ty");
    };

    const frame = () => {
      raf = 0;
      if (magnet) {
        const r = magnet.getBoundingClientRect();
        const s = Number(magnet.dataset.magnetic) || 0.3;
        const max = Number(magnet.dataset.magneticMax) || 8;
        const clamp = (v: number) => Math.max(-max, Math.min(max, v));
        magnet.style.setProperty("--mx", `${clamp((px - (r.left + r.width / 2)) * s).toFixed(2)}px`);
        magnet.style.setProperty("--my", `${clamp((py - (r.top + r.height / 2)) * s).toFixed(2)}px`);
      }
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const nx = (px - r.left) / r.width - 0.5;
        const ny = (py - r.top) / r.height - 0.5;
        tilt.style.setProperty("--tx", `${(-ny * 4).toFixed(2)}deg`);
        tilt.style.setProperty("--ty", `${(nx * 5).toFixed(2)}deg`);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      const t = e.target instanceof Element ? e.target : null;

      const m = t?.closest<HTMLElement>("[data-magnetic]") ?? null;
      if (m !== magnet) {
        if (magnet) releaseMagnet(magnet);
        magnet = m;
        magnet?.setAttribute("data-magnet-on", "");
      }
      const tl = t?.closest<HTMLElement>("[data-tilt]") ?? null;
      if (tl !== tilt) {
        if (tilt) releaseTilt(tilt);
        tilt = tl;
        tilt?.setAttribute("data-tilt-on", "");
      }
      if (!raf && (magnet || tilt)) raf = requestAnimationFrame(frame);
    };

    const onLeave = () => {
      if (magnet) releaseMagnet(magnet);
      if (tilt) releaseTilt(tilt);
      magnet = tilt = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      onLeave();
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  return null;
}
