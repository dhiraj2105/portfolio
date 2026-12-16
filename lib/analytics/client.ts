// Browser half of first-party analytics. Kept tiny on purpose (budget: the
// tracker is at most 2 KB gzipped) and never throws into the page.
//
// - Starts when the browser is idle, never before the page is usable.
// - Silent under Do Not Track, Global Privacy Control, automation (webdriver)
//   and the "a:off" localStorage opt-out. No cookies, nothing else stored.
// - One beacon when a page view starts; the rest is queued and sent when the
//   page is hidden or left (or at 20 queued events).
// - Engaged time: the tab is visible and the reader did something in the last
//   15 s. Timestamps only, no timers.
// - Everything else (clicks, section views, read depth, code copies, Web
//   Vitals) lives in ./extras, loaded lazily right after start, so it costs
//   the first load nothing.
// - Add ?debug to a URL to also log every event to the console.
import type { ClientEvent, EventName } from "./events";

const ENDPOINT = "/api/e";
const IDLE_MS = 15_000;
const MAX_ENGAGED_MS = 30 * 60_000;
const ACTIVITY = ["scroll", "pointerdown", "pointermove", "keydown", "touchstart"];

let on = false;
let debug = false;
let started = false;
let ready = false;
let queue: ClientEvent[] = [];

// The current page view.
let pv = "";
let path = "";
let t0 = 0;
let engaged = 0; // ms from closed activity gaps
let last: number | null = null; // last activity while visible; null when hidden
let maxScroll = 0;
let sentEngaged = -1;
let ext: typeof import("./extras") | null = null;

const now = () => performance.now();
export const seconds = () => Math.round(engagedMs() / 1000);

const engagedMs = (t = now()) =>
  Math.min(MAX_ENGAGED_MS, engaged + (last === null ? 0 : Math.min(t - last, IDLE_MS)));

export function track(n: EventName, props?: Record<string, unknown>, p = path) {
  if (!on || !pv) return;
  const e: ClientEvent = { n, p, pv, at_s: seconds(), ...(props && { props }) };
  if (debug) console.debug("[analytics]", e);
  queue.push(e);
  // Late events (Web Vitals arrive as the page hides) must not wait in the queue.
  if (queue.length >= 20 || document.visibilityState === "hidden") flush();
}

export function flush() {
  if (!queue.length) return;
  const body = JSON.stringify(queue);
  queue = [];
  try {
    // A string body goes as text/plain: no CORS preflight, survives page unload.
    if (!navigator.sendBeacon?.(ENDPOINT, body)) {
      fetch(ENDPOINT, { method: "POST", body, keepalive: true }).catch(() => {});
    }
  } catch {}
}

function measureScroll() {
  const h = document.documentElement.scrollHeight;
  const pct = h ? Math.min(100, Math.round(((scrollY + innerHeight) / h) * 100)) : 100;
  if (pct > maxScroll) maxScroll = pct;
}

function activity() {
  if (document.visibilityState !== "visible") return;
  const t = now();
  if (last !== null && t - last < 1000) return; // at most one update a second
  if (last !== null) engaged += Math.min(t - last, IDLE_MS);
  last = t;
  measureScroll();
}

function sendEngagement() {
  if (!pv) return;
  measureScroll();
  ext?.check();
  const s = seconds();
  if (s === sentEngaged) return;
  sentEngaged = s; // cumulative per page view: the server keeps the largest value
  track("engagement", { engaged_s: s, total_s: Math.round((now() - t0) / 1000), max_scroll: maxScroll });
}

function onVisibility() {
  if (document.visibilityState === "hidden") {
    if (last !== null) engaged += Math.min(now() - last, IDLE_MS);
    last = null;
    sendEngagement();
    flush();
  } else activity();
}

function beginPage(nav: "load" | "soft") {
  pv = Math.random().toString(36).slice(2, 10);
  path = location.pathname;
  t0 = now();
  engaged = 0;
  maxScroll = 0;
  sentEngaged = -1;
  last = document.visibilityState === "visible" ? t0 : null;
  const w = innerWidth;
  const props: Record<string, unknown> = {
    nav,
    vw: w < 640 ? "sm" : w < 1024 ? "md" : w < 1440 ? "lg" : "xl",
    lang: navigator.language,
  };
  let ref: URL | null = null;
  try {
    ref = document.referrer ? new URL(document.referrer) : null;
  } catch {}
  if (nav === "load") {
    if (ref && ref.host !== location.host) props.ref = ref.hostname;
    const q = new URLSearchParams(location.search);
    for (const k of ["utm_source", "utm_medium", "utm_campaign"]) {
      const v = q.get(k);
      if (v) props[k] = v.slice(0, 80);
    }
  }
  track("pageview", props);
  if (document.querySelector('[data-page="404"]')) {
    track("not_found", ref ? { ref: ref.host === location.host ? ref.pathname : ref.hostname } : {});
  }
  ext?.page();
}

function init() {
  ready = true;
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  let optedOut = false;
  try {
    optedOut = localStorage.getItem("a:off") === "1";
  } catch {}
  debug = /[?&]debug(=|&|$)/.test(location.search);
  on = !(n.doNotTrack === "1" || n.globalPrivacyControl || n.webdriver || optedOut);
  if (!on) {
    if (debug) console.debug("[analytics] off: Do Not Track, GPC, automation or opt-out");
    return;
  }
  for (const ev of ACTIVITY) addEventListener(ev, activity, { passive: true, capture: true });
  document.addEventListener("visibilitychange", onVisibility);
  addEventListener("pagehide", () => {
    sendEngagement();
    flush();
  });
  // Back/forward cache restores don't re-run React: count them as a new view.
  addEventListener("pageshow", (e) => {
    if (e.persisted) {
      beginPage("load");
      flush();
    }
  });
  beginPage("load");
  flush();
  import("./extras")
    .then((m) => {
      ext = m;
      m.init();
    })
    .catch(() => {});
}

/** Called once, on mount. Waits for the browser to be idle. */
export function start() {
  if (started) return;
  started = true;
  const idle =
    (window.requestIdleCallback as ((cb: () => void, o?: { timeout: number }) => number) | undefined) ??
    ((cb: () => void) => setTimeout(cb, 1));
  idle(() => {
    try {
      init();
    } catch {}
  }, { timeout: 3000 });
}

/** Called on every client-side route change. */
export function navigate() {
  if (!ready || !on || location.pathname === path) return;
  try {
    sendEngagement();
    beginPage("soft");
    flush();
  } catch {}
}
