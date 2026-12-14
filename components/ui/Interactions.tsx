"use client";

import { useEffect } from "react";

/*
 * Pointer-driven micro-interactions, by event delegation (like CustomCursor),
 * so elements rendered later still react. Styles live in globals.css.
 *
 *  - [data-magnetic="0.3"]   drifts toward the pointer by that fraction of the
 *                            pointer's offset (default 0.3), capped by
 *                            data-magnetic-max px (default 8), then springs back
 *  - [data-tilt="5"]         tilts up to that many degrees toward the pointer
 *                            (default 5) and exposes --nx/--ny (-0.5..0.5) for
 *                            .layer depth planes and --gx/--gy for .sheen
 *  - [data-tilt][data-gyro]  on touch devices, the same from device tilt
 *
 * Nothing at all under prefers-reduced-motion. Work happens in at most one rAF
 * per event, and only while over (or, for gyro, looking at) such an element.
 */
function setTilt(el: HTMLElement, nx: number, ny: number) {
  const max = Number(el.dataset.tilt) || 5;
  el.style.setProperty("--tx", `${(-ny * max * 0.8).toFixed(2)}deg`);
  el.style.setProperty("--ty", `${(nx * max).toFixed(2)}deg`);
  el.style.setProperty("--nx", nx.toFixed(3));
  el.style.setProperty("--ny", ny.toFixed(3));
}

/*
 * Touch devices: drive [data-gyro] hosts from device orientation, while they
 * are on screen. No permission prompt is ever shown (iOS needs one, so there
 * it simply stays still). The slow .layer transition smooths sensor noise.
 */
function gyro() {
  const hosts = [...document.querySelectorAll<HTMLElement>("[data-tilt][data-gyro]")];
  if (!hosts.length || !("DeviceOrientationEvent" in window)) return;

  const visible = new Set<HTMLElement>();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const el = e.target as HTMLElement;
      if (e.isIntersecting) visible.add(el);
      else visible.delete(el);
    }
  });
  hosts.forEach((h) => io.observe(h));

  let raf = 0;
  let nx = 0;
  let ny = 0;
  const onOrient = (e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null || !visible.size) return;
    // Phones are usually held ~45° from flat; that pose is neutral.
    nx = Math.max(-0.5, Math.min(0.5, e.gamma / 50));
    ny = Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 50));
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        visible.forEach((h) => setTilt(h, nx, ny));
      });
  };
  window.addEventListener("deviceorientation", onOrient);
  return () => {
    window.removeEventListener("deviceorientation", onOrient);
    cancelAnimationFrame(raf);
    io.disconnect();
  };
}

export default function Interactions() {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    if (!fine.matches) return gyro();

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
      for (const v of ["--tx", "--ty", "--nx", "--ny", "--gx", "--gy"]) el.style.removeProperty(v);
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
        const nx = Math.max(-0.5, Math.min(0.5, (px - r.left) / r.width - 0.5));
        const ny = Math.max(-0.5, Math.min(0.5, (py - r.top) / r.height - 0.5));
        setTilt(tilt, nx, ny);
        tilt.style.setProperty("--gx", `${((nx + 0.5) * 100).toFixed(1)}%`);
        tilt.style.setProperty("--gy", `${((ny + 0.5) * 100).toFixed(1)}%`);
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
