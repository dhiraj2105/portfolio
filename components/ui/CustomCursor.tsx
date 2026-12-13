"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE = "a, button, [role='button'], input, textarea, select, summary, label, .interactive, [data-cursor]";

/*
 * Follower ring for fine pointers.
 *
 * Fixes over the old version:
 *  - event delegation (pointerover/out on document) instead of binding
 *    listeners once on mount, so elements rendered later (palette, swapped
 *    project panels, client-only content) still react
 *  - the rAF loop sleeps once the ring has caught up with the pointer
 *  - hidden on touch / coarse pointers, when the pointer leaves the window,
 *    and replaced by no animation under prefers-reduced-motion
 *  - `data-cursor="Label"` turns the ring into a labelled pill
 */
export default function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    const label = labelRef.current;
    if (!ring || !label) return;

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches) return;

    const target = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    let raf = 0;
    let looping = false;

    const render = () => {
      ring.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
    };

    const tick = () => {
      const k = reduced.matches ? 1 : 0.2;
      pos.x += (target.x - pos.x) * k;
      pos.y += (target.y - pos.y) * k;
      render();
      if (Math.abs(target.x - pos.x) < 0.1 && Math.abs(target.y - pos.y) < 0.1) {
        looping = false;
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!looping) {
        looping = true;
        raf = requestAnimationFrame(tick);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      target.x = e.clientX;
      target.y = e.clientY;
      if (!ring.classList.contains("is-visible")) {
        pos.x = target.x;
        pos.y = target.y;
        ring.classList.add("is-visible");
      }
      wake();
    };

    const setState = (el: Element | null) => {
      const hit = el?.closest(INTERACTIVE) ?? null;
      const text = hit?.closest("[data-cursor]")?.getAttribute("data-cursor") ?? "";
      ring.classList.toggle("is-active", !!hit);
      ring.classList.toggle("has-label", !!text);
      label.textContent = text;
    };

    const onOver = (e: PointerEvent) => setState(e.target as Element);
    const onLeave = () => ring.classList.remove("is-visible");
    const onDown = () => ring.classList.add("is-pressed");
    const onUp = () => ring.classList.remove("is-pressed");

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("blur", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  return (
    <div ref={ringRef} className="cursor-ring" aria-hidden="true">
      <span ref={labelRef} className="cursor-label" />
    </div>
  );
}
