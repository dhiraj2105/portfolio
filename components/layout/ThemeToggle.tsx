"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { getTheme, subscribeTheme, switchTheme, syncThemeColor } from "./theme";

/** Sun/moon switch. The icon morph, hover and reveal are CSS (globals.css, "Theme switch"). */
export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "dark" as const);
  const path = usePathname();
  useEffect(syncThemeColor, [path]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={theme === "light"}
      aria-label="Light theme"
      data-magnetic="0.3"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        switchTheme(r.left + r.width / 2, r.top + r.height / 2);
      }}
      className="theme-toggle mx-1 grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-fg"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" className="theme-icon" aria-hidden>
        <mask id="theme-bite">
          <rect x="-6" y="-6" width="36" height="36" fill="#fff" />
          <circle className="bite" cx="16.5" cy="7.5" r="6.8" fill="#000" />
        </mask>
        <g mask="url(#theme-bite)">
          <circle className="disc" cx="12" cy="12" r="4.6" fill="currentColor" />
        </g>
        <g className="rays" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M12 2.2v2.2M12 19.6v2.2M2.2 12h2.2M19.6 12h2.2M5.07 5.07l1.56 1.56M17.37 17.37l1.56 1.56M5.07 18.93l1.56-1.56M17.37 6.63l1.56-1.56" />
        </g>
      </svg>
    </button>
  );
}
