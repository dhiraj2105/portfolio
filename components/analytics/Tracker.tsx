"use client";

// Mounts the first-party tracker (lib/analytics/client.ts). Renders nothing and
// never re-renders on its own; it only reports client-side route changes.
// Lives in SiteChrome, so it runs on public pages only, never on /admin.
import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { navigate, start } from "@/lib/analytics/client";

export default function Tracker() {
  const pathname = usePathname();
  useEffect(start, []);
  useEffect(() => navigate(), [pathname]);
  return null;
}
