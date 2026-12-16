// The lazy half of the tracker: loaded by ./client right after it starts, so
// none of this is in the first-load JavaScript. Only runs when tracking is on.
//
// - Clicks: one delegated listener. `data-track="name"` on a link, or on a
//   container (then every link inside counts, with its 1-based position);
//   extra `data-track-*` attributes become props (`data-track-slug` → slug).
//   Résumé PDFs, mailto and RSS links are named without attributes, and every
//   external link also sends `outbound`.
// - Home: `section_view` once a section has held the middle of the screen 1 s.
// - Posts: `read_depth` at 25/50/75/100% of `.prose-post`; `read_complete`
//   when the end is reached after ≥ 40% of the reading time (`data-read-min`).
// - `code_copy` when text is copied from a code block in a post.
// - Web Vitals of the hard load, from the web-vitals library.
import { seconds, track } from "./client";

let cleanup: (() => void)[] = [];
let readMin = 0; // > 0 on a post: its reading time in minutes
let depth = 0; // highest read depth reached (25/50/75/100)
let readDone = false;

/** A real read: the end of the post was reached after ≥ 40% of its reading time. */
export function check() {
  const s = seconds();
  if (readMin && !readDone && depth === 100 && s >= readMin * 24) {
    readDone = true;
    track("read_complete", { engaged_s: s, reading_min: readMin });
  }
}

/** Calls `hit(el)` once per element after it has been inside `margin` for `ms`. */
function watch(els: Element[], hit: (el: Element) => void, ms: number, margin: string) {
  const timers = new Map<Element, ReturnType<typeof setTimeout>>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          timers.set(e.target, setTimeout(() => (io.unobserve(e.target), hit(e.target)), ms));
        } else clearTimeout(timers.get(e.target));
      }
    },
    { rootMargin: margin },
  );
  els.forEach((el) => io.observe(el));
  cleanup.push(() => (io.disconnect(), timers.forEach(clearTimeout)));
}

/** Set up the watchers for the page that just began (and tear down the last one's). */
export function page() {
  cleanup.forEach((f) => f());
  cleanup = [];
  depth = 0;
  readDone = false;
  if (location.pathname === "/") {
    watch(
      [...document.querySelectorAll("main section[id]")],
      (el) => track("section_view", { section: el.id }),
      1000,
      "-40% 0px -40% 0px",
    );
  }
  const article = document.querySelector<HTMLElement>(".prose-post");
  readMin = Number(article?.dataset.readMin) || 0;
  if (!article) return;
  if (getComputedStyle(article).position === "static") article.style.position = "relative";
  // Four invisible markers at 25/50/75/100% of the post body.
  const marks = [25, 50, 75, 100].map((d) => {
    const m = document.createElement("i");
    m.dataset.depth = String(d);
    m.ariaHidden = "true";
    m.style.cssText = `position:absolute;left:0;width:1px;height:1px;pointer-events:none;top:calc(${d}% - 1px)`;
    article.append(m);
    return m;
  });
  watch(
    marks,
    (el) => {
      const d = Number((el as HTMLElement).dataset.depth);
      if (d > depth) depth = d;
      track("read_depth", { depth: d });
      check();
    },
    0,
    "0px",
  );
  cleanup.push(() => marks.forEach((m) => m.remove()));
}

function onClick(ev: MouseEvent) {
  const el = ev.target instanceof Element ? ev.target : null;
  const a = el?.closest<HTMLAnchorElement>("a[href]");
  const box = el?.closest<HTMLElement>("[data-track]");
  if (!el || (!a && !box)) return;
  const area = el.closest("section[id],header,footer,[role=dialog]");
  const props: Record<string, unknown> = {
    placement: area?.id || (area?.getAttribute("role") === "dialog" ? "palette" : area?.tagName.toLowerCase()),
  };
  let url: URL | null = null;
  try {
    url = a ? new URL(a.href) : null;
  } catch {}
  const internal = url?.host === location.host;
  if (url) props.target = url.protocol === "mailto:" ? "mailto" : internal ? url.pathname + url.hash : url.hostname;
  for (const [k, v] of Object.entries({ ...box?.dataset, ...a?.dataset })) {
    if (k.startsWith("track") && k !== "track") props[k[5].toLowerCase() + k.slice(6)] = v;
  }
  if (a && box && box !== a) props.position = [...box.querySelectorAll("a[href]")].indexOf(a) + 1;
  const name =
    url && /\.pdf$/i.test(url.pathname)
      ? "resume_download"
      : url?.protocol === "mailto:"
        ? "contact"
        : url?.pathname.endsWith("/rss.xml")
          ? "rss_click"
          : box?.dataset.track;
  if (name) track("click", { ...props, name });
  if (url && /^https?:$/.test(url.protocol) && !internal) {
    track("outbound", { domain: url.hostname, path: url.pathname, placement: props.placement });
  }
}

function onCopy() {
  const n = getSelection()?.anchorNode;
  const pre = (n instanceof Element ? n : n?.parentElement)?.closest(".prose-post pre");
  if (!pre) return;
  const lang = pre.querySelector("code")?.className.match(/language-([\w-]+)/)?.[1];
  track("code_copy", { block: [...document.querySelectorAll(".prose-post pre")].indexOf(pre) + 1, lang });
}

export function init() {
  document.addEventListener("click", onClick, { capture: true, passive: true });
  document.addEventListener("copy", onCopy);
  page();
  // Web Vitals describe the hard load, so they're filed under its path even
  // if they arrive after a client-side navigation.
  const loadPath = location.pathname;
  import("web-vitals")
    .then(({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
      for (const f of [onCLS, onFCP, onINP, onLCP, onTTFB]) {
        f((m) => track("vitals", { metric: m.name, value: m.value, rating: m.rating }, loadPath));
      }
    })
    .catch(() => {});
}
