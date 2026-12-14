"use client";

import { useEffect, useRef, useState } from "react";

import { useInView } from "@/lib/hooks/useInView";

// api.npmjs.org silently clips a range to its last 18 months, so an all-time
// total is summed from consecutive windows that start at the first publish.
const WINDOW_DAYS = 500;
const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

async function totalDownloads(name: string, since: string, signal: AbortSignal) {
  const today = Date.parse(iso(Date.now()));
  const ranges: string[] = [];
  for (let start = Date.parse(since); start <= today; start += WINDOW_DAYS * DAY) {
    const end = Math.min(start + (WINDOW_DAYS - 1) * DAY, today);
    ranges.push(`${iso(start)}:${iso(end)}`);
  }
  const counts = await Promise.all(
    ranges.map(async (range) => {
      const res = await fetch(
        `https://api.npmjs.org/downloads/point/${range}/${encodeURIComponent(name)}`,
        { signal },
      );
      if (!res.ok) throw new Error(`npm ${res.status}`);
      const body: { downloads?: number } = await res.json();
      return body.downloads ?? 0;
    }),
  );
  return counts.reduce((a, b) => a + b, 0);
}

const sinceLabel = (since: string) =>
  new Date(`${since}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/** All-time npm downloads, fetched in the browser once the card nears the viewport. */
export default function NpmDownloads({ name, since }: { name: string; since: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const near = useInView(ref, { rootMargin: "400px 0px" });
  const [state, setState] = useState<"idle" | "error" | number>("idle");

  useEffect(() => {
    if (!near || state !== "idle") return;
    const ctrl = new AbortController();
    totalDownloads(name, since, ctrl.signal).then(
      (n) => setState(n),
      (err: unknown) => {
        if ((err as Error).name !== "AbortError") setState("error");
      },
    );
    return () => ctrl.abort();
  }, [near, state, name, since]);

  if (state === "error") return null;

  return (
    <p
      ref={ref}
      className="mt-4 flex min-h-6 items-center gap-2.5 text-sm text-muted"
      aria-live="polite"
      title="Counted live from the npm registry"
    >
      <span
        aria-hidden
        className={`size-1.5 rounded-full ${typeof state === "number" ? "bg-accent" : "bg-dim"}`}
      />
      {typeof state === "number" ? (
        <span>
          <span className="num text-fg">{state.toLocaleString("en-US")}</span> downloads on npm
          since {sinceLabel(since)}
        </span>
      ) : (
        <span className="text-dim">Counting npm downloads…</span>
      )}
    </p>
  );
}
