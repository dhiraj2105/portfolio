"use client";

import { useRef } from "react";

import { useInView, usePageVisible } from "@/lib/hooks/useInView";

/** Pauses descendant CSS animations while off screen or in a hidden tab. */
export default function Pausable({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { rootMargin: "100px" });
  const visible = usePageVisible();

  return (
    <div ref={ref} data-paused={!(inView && visible)} className={className}>
      {children}
    </div>
  );
}
