"use client";

// A thin bar at the top while a dashboard link is loading. loading.tsx covers
// moving between screens; this also covers range, sort and filter links,
// which only change the query string (Next may keep the old page visible
// while the new one renders). It disappears once the new URL renders.
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function NavProgress() {
  const here = `${usePathname()}?${useSearchParams().toString()}`;
  // The URL a link was clicked on: loading while we're still on it.
  const [from, setFrom] = useState<string | null>(null);
  const pending = from === here;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith("/admin") || url.pathname.startsWith("/admin/export")) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      setFrom(`${location.pathname}?${location.search.slice(1)}`);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Never stuck: give up after 15 s.
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => setFrom(null), 15_000);
    return () => clearTimeout(t);
  }, [pending]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden">
      {pending && (
        <div className="h-full w-full origin-left bg-accent motion-safe:animate-[navprogress_8s_cubic-bezier(0.1,0.7,0.2,1)_forwards] motion-reduce:opacity-60" />
      )}
    </div>
  );
}
