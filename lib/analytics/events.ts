// First-party analytics: the event catalog, shared by the browser tracker
// (types only) and the collector (validation). No Node APIs, no secrets.
// Phase 1 events: pageview, engagement. Phase 2 adds the rest of the catalog
// in project_plan/analytics_roadmap.md, section 4.

export type EventName = "pageview" | "engagement";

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
export type CleanEvent = { n: EventName; p: string; pv: string; at_s: number; props: Props };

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

/** Free text people control (utm_*): no control characters, capped. */
const text = (v: unknown, max: number) => str(v, max, /^[^\u0000-\u001f\u007f]+$/);

const PROPS: Record<EventName, (p: Record<string, unknown>) => Props | null> = {
  pageview: (p) => {
    const nav = oneOf(p.nav, ["load", "soft"] as const);
    if (!nav) return null;
    return clean({
      nav,
      vw: oneOf(p.vw, ["sm", "md", "lg", "xl"] as const),
      lang: str(p.lang, 16, /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/),
      ref: str(p.ref, 100, /^[a-z0-9.-]+$/i)?.toLowerCase().replace(/^www\./, ""),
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
  return { n, p, pv, at_s: int(r.at_s, 0, LIMITS.engagedMaxS) ?? 0, props };
}
