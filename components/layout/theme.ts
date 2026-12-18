import { site } from "@/lib/site";

// Light/dark theme for the public site. Dark is the default; a visitor's
// choice is kept in localStorage and lives on <html data-theme="light">
// (tokens in globals.css). Pages stay static: nothing here needs the server.

export type Theme = "dark" | "light";
const KEY = "theme";

/** Runs inline before first paint (SiteChrome), so a saved choice never flashes. */
export const themeScript = `try{if(localStorage.getItem("${KEY}")==="light"){document.documentElement.dataset.theme="light";var m=document.querySelector('meta[name="theme-color"]');if(m)m.content="${site.themeColorLight}"}}catch(e){}`;

const listeners = new Set<() => void>();

export const getTheme = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

/** The browser UI colour (phones). Next re-renders this tag on navigation. */
export function syncThemeColor() {
  const color = getTheme() === "light" ? site.themeColorLight : site.themeColor;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => (m.content = color));
}

function apply(theme: Theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme-swap", "");
  if (theme === "light") root.dataset.theme = "light";
  else delete root.dataset.theme;
  void getComputedStyle(document.body).color; // flush with transitions off
  root.removeAttribute("data-theme-swap");
  syncThemeColor();
  listeners.forEach((fn) => fn());
}

export function subscribeTheme(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) apply(e.newValue === "light" ? "light" : "dark"); // another tab
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

let running: ViewTransition | null = null;

/** Switch theme, opening the new one as a circle from (x, y) where supported. */
export function switchTheme(x: number, y: number) {
  running?.skipTransition(); // a quick second click takes over
  const next: Theme = getTheme() === "light" ? "dark" : "light";
  try {
    localStorage.setItem(KEY, next);
  } catch {}

  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply(next);
    return;
  }
  const root = document.documentElement;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty("--reveal-x", `${x}px`);
  root.style.setProperty("--reveal-y", `${y}px`);
  root.style.setProperty("--reveal-r", `${Math.ceil(r)}px`);
  root.setAttribute("data-theme-reveal", "");
  const t = document.startViewTransition(() => apply(next));
  running = t;
  t.ready.catch(() => {}); // skipped, or the tab is hidden: the theme still changes
  t.finished.finally(() => {
    if (running !== t) return;
    running = null;
    root.removeAttribute("data-theme-reveal");
    for (const v of ["--reveal-x", "--reveal-y", "--reveal-r"]) root.style.removeProperty(v);
  });
}
