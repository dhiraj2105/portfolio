"use client";

import { useSyncExternalStore } from "react";

// "Don't track this browser": the tracker reads localStorage "a:off" on start
// (lib/analytics/client.ts) and sends nothing while it is "1".
const KEY = "a:off";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
};
const read = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export default function TrackToggle() {
  const off = useSyncExternalStore(subscribe, read, () => null);
  const set = (v: boolean) => {
    try {
      if (v) localStorage.setItem(KEY, "1");
      else localStorage.removeItem(KEY);
    } catch {}
    listeners.forEach((fn) => fn());
  };
  if (off === null) return <p className="text-sm text-muted">Checking this browser…</p>;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button
        type="button"
        role="switch"
        aria-checked={off}
        onClick={() => set(!off)}
        className="inline-flex items-center gap-3 rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:border-accent/60"
      >
        <span aria-hidden className={`relative h-4 w-7 rounded-full transition-colors ${off ? "bg-accent/80" : "bg-line"}`}>
          <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-fg transition-[left] ${off ? "left-3.5" : "left-0.5"}`} />
        </span>
        Don&rsquo;t track this browser
      </button>
      <span className="text-sm text-muted">
        {off ? "Your own visits from this browser are not recorded." : "Your visits from this browser are recorded like anyone else's."}
      </span>
    </div>
  );
}
