// First-party analytics: the event catalog, shared by the browser tracker
// (types only) and the collector (validation). No Node APIs, no secrets.
// Catalog and meaning of each event: project_plan/analytics_roadmap.md, section 4.

/** Events the browser sends. */
export type EventName =
  | "pageview"
  | "engagement"
  | "click"
  | "outbound"
  | "section_view"
  | "map_inspect"
  | "read_depth"
  | "read_complete"
  | "code_copy"
  | "search"
  | "tag_filter"
  | "page_change"
  | "palette_open"
  | "palette_select"
  | "not_found"
  | "vitals";

/**
 * The browser sends every tracked click as `click` with `props.name` (from a
 * `data-track` attribute, or detected: résumé PDF, mailto, RSS). The collector
 * stores these names as events of their own; anything else stays `click`.
 */
const CLICK_EVENTS = [
  "resume_download",
  "contact",
  "project_open",
  "rss_click",
  "related_click",
  "toc_click",
  "search_select",
  "nav",
  "map_link",
] as const;

export type StoredName = EventName | (typeof CLICK_EVENTS)[number];

/** What the tracker sends. `at_s` = engaged seconds since the page view began. */
export type ClientEvent = {
  n: EventName;
  p: string;
  pv: string;
  at_s: number;
  props?: Record<string, unknown>;
};

export type Props = Record<string, string | number>;

/** A validated event, ready for the server to enrich. */
export type CleanEvent = { n: StoredName; p: string; pv: string; at_s: number; props: Props };

export const LIMITS = { bodyBytes: 16_384, events: 25, engagedMaxS: 1_800 } as const;

const str = (v: unknown, max: number, re?: RegExp) =>
  typeof v === "string" && v.length > 0 && v.length <= max && (!re || re.test(v)) ? v : undefined;

const int = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : undefined;

const oneOf = <T extends string>(v: unknown, list: readonly T[]) =>
  list.includes(v as T) ? (v as T) : undefined;

/** Drop undefined values. */
const clean = (o: Record<string, string | number | undefined>): Props =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Props;

/** Free text (utm_*, tags): no control characters, capped. */
const text = (v: unknown, max: number) => str(v, max, /^[^\u0000-\u001f\u007f]+$/);

/** Identifiers: slugs, section ids, command ids, heading ids. */
const ident = (v: unknown, max = 80) => str(v, max, /^[A-Za-z0-9_-]+$/);

const host = (v: unknown) => str(v, 100, /^[a-z0-9.-]+$/i)?.toLowerCase().replace(/^www\./, "");

/**
 * Something a person typed into a search box. Lowercased and trimmed; if it
 * looks like an email address or a phone number it is replaced, never stored.
 */
const query = (v: unknown) => {
  const q = text(v, 80)?.trim().toLowerCase();
  if (!q) return undefined;
  return /@/.test(q) || /(\d[\s().-]*){6,}/.test(q) ? "(redacted)" : q;
};

/** Click target: an internal path (with #hash), "mailto", or a host name. */
const target = (v: unknown) =>
  v === "mailto" ? v : (str(v, 200, /^\/[^\s?]*$/) ?? host(v));

const PROPS: Record<EventName, (p: Record<string, unknown>) => Props | null> = {
  pageview: (p) => {
    const nav = oneOf(p.nav, ["load", "soft"] as const);
    if (!nav) return null;
    return clean({
      nav,
      vw: oneOf(p.vw, ["sm", "md", "lg", "xl"] as const),
      lang: str(p.lang, 16, /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/),
      ref: host(p.ref),
      utm_source: text(p.utm_source, 80),
      utm_medium: text(p.utm_medium, 80),
      utm_campaign: text(p.utm_campaign, 80),
    });
  },
  engagement: (p) => {
    const engaged = int(p.engaged_s, 0, LIMITS.engagedMaxS);
    if (engaged === undefined) return null;
    return clean({
      engaged_s: engaged,
      total_s: int(p.total_s, 0, 86_400) ?? engaged,
      max_scroll: int(p.max_scroll, 0, 100) ?? 0,
    });
  },
  click: (p) => {
    const name = ident(p.name, 40);
    if (!name) return null;
    return clean({
      name,
      placement: ident(p.placement, 40),
      target: target(p.target),
      position: int(p.position, 1, 200),
      slug: ident(p.slug),
      kind: ident(p.kind, 20),
      source: ident(p.source, 20),
      q: query(p.q),
    });
  },
  outbound: (p) => {
    const domain = host(p.domain);
    if (!domain) return null;
    return clean({ domain, path: str(p.path, 200, /^\/[^\s?#]*$/), placement: ident(p.placement, 40) });
  },
  section_view: (p) => {
    const section = ident(p.section, 40);
    return section ? { section } : null;
  },
  map_inspect: (p) => {
    const node = ident(p.node, 40);
    return node ? { node } : null;
  },
  read_depth: (p) => {
    const depth = [25, 50, 75, 100].includes(p.depth as number) ? (p.depth as number) : undefined;
    return depth ? { depth } : null;
  },
  read_complete: (p) => {
    const engaged = int(p.engaged_s, 0, LIMITS.engagedMaxS);
    if (engaged === undefined) return null;
    return clean({ engaged_s: engaged, reading_min: int(p.reading_min, 1, 300) });
  },
  code_copy: (p) => {
    const block = int(p.block, 1, 200);
    return block ? clean({ block, lang: ident(p.lang, 20) }) : null;
  },
  search: (p) => {
    const q = query(p.q);
    if (!q) return null;
    return clean({ q, results: int(p.results, 0, 10_000) ?? 0, tag: text(p.tag, 40) });
  },
  tag_filter: (p) => {
    const tag = text(p.tag, 40);
    return tag ? { tag, on: p.on ? 1 : 0 } : null;
  },
  page_change: (p) => {
    const page = int(p.page, 1, 1000);
    return page ? { page } : null;
  },
  palette_open: (p) => {
    const via = oneOf(p.via, ["keys", "button"] as const);
    return via ? { via } : null;
  },
  palette_select: (p) => {
    const command = ident(p.command, 40);
    if (!command) return null;
    return clean({
      command,
      q: query(p.q),
      position: int(p.position, 1, 50),
      open_ms: int(p.open_ms, 0, 600_000),
    });
  },
  not_found: (p) => clean({ ref: str(p.ref, 200, /^\/[^\s?]*$/) ?? host(p.ref) }),
  vitals: (p) => {
    const metric = oneOf(p.metric, ["LCP", "INP", "CLS", "FCP", "TTFB"] as const);
    const v = typeof p.value === "number" && Number.isFinite(p.value) ? Math.max(0, Math.min(p.value, 120_000)) : undefined;
    if (!metric || v === undefined) return null;
    return clean({
      metric,
      value: metric === "CLS" ? Math.round(v * 10_000) / 10_000 : Math.round(v),
      rating: oneOf(p.rating, ["good", "needs-improvement", "poor"] as const),
    });
  },
};

/** Validate one event from the wire. Unknown names, bad shapes and stray props are dropped. */
export function sanitize(raw: unknown): CleanEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const n = r.n as EventName;
  const fn = typeof n === "string" && Object.hasOwn(PROPS, n) ? PROPS[n] : undefined;
  const p = str(r.p, 200, /^\/[^\s?#]*$/);
  const pv = str(r.pv, 16, /^[a-z0-9]+$/);
  if (!fn || !p || !pv) return null;
  const props = fn(r.props && typeof r.props === "object" ? (r.props as Record<string, unknown>) : {});
  if (!props) return null;

  let name: StoredName = n;
  if (n === "click" && (CLICK_EVENTS as readonly string[]).includes(String(props.name))) {
    name = props.name as StoredName;
    delete props.name;
    if (name === "contact" && typeof props.target === "string") {
      // mailto -> email; linkedin.com -> linkedin
      props.channel = props.target === "mailto" ? "email" : (props.target.split(".").slice(-2, -1)[0] ?? "other");
    }
  }
  return { n: name, p, pv, at_s: int(r.at_s, 0, LIMITS.engagedMaxS) ?? 0, props };
}
