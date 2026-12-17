import "server-only";

import type { AnyBulkWriteOperation, Db, Document } from "mongodb";

// Daily summaries (analytics_roadmap.md sections 5, 6.2 and 11).
//
// summarizeDay() reads one IST day of raw_events and works out every daily_*
// document in memory (a portfolio day is a few thousand events). writeDay()
// stores them: each document is replaced by its key and any left over from an
// earlier run is removed, so running a day twice gives identical documents.
// raw_events is only ever read here, never changed.
//
// catchUp() is the no-cron "lazy" job: the dashboard calls it, and it rolls up
// every finished day that isn't summarised yet, at most 31 per call.
//
// Definitions worth knowing:
// - A page view belongs to the day of its `pageview` event. Later events of the
//   same page view are matched by `pv` up to 6 hours past midnight, so a read
//   that runs over midnight still counts on the day it began.
// - engagement events are cumulative: the largest value per page view counts.
// - Visit: a visitor's page views with gaps under 30 minutes (gap = from the
//   end of one page view, start + total_s, to the start of the next).
// - Bounce: a visit with one page view and under 10 s engaged.
// - Countries, regions, devices, OS, browsers, viewports and languages count
//   visitors (first page view of the day); channels, referrers and campaigns
//   count visits (by their entry).
// - Filters (dashboard, section 10) select visits: a visit is kept if it
//   matches every filter (country and device of its first page view, channel
//   and referrer of its entry, and "page" = it viewed that path).
//
// Version 2 added regions, languages, campaigns, engaged_hist and hours to
// daily_site, and bounces and channels to daily_pages. Version 3 added
// per-post breakdowns (engaged_hist, toc_by, copies_by, outbound_by,
// related_by), at_hist and the "_path" / "_path_ref" keys to daily_events,
// and the raw values to daily_vitals (so p75 over a range is exact).
// catchUp() rebuilds days made by an older version while their raw events
// still exist.

export const ROLLUP_VERSION = 3;
const MAX_VITAL_VALUES = 2000;
const VISIT_GAP_MS = 30 * 60_000;
const BOUNCE_S = 10;
const SPILL_MS = 6 * 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
const MAX_DAYS_PER_CALL = 31;
const RAW_TTL_DAYS = 400;
/** Engaged-time histogram buckets (seconds): <10, 10-30, 30-60, 60-180, 180-600, 600+. */
export const ENGAGED_BUCKETS = [10, 30, 60, 180, 600];
const TOP = 20;

export type Raw = {
  ts: Date;
  m: { n: string; path: string };
  route: string;
  pv: string;
  v: string;
  at_s: number;
  props?: Record<string, string | number>;
  ref?: { domain?: string; channel: string };
  utm?: { source?: string; medium?: string; campaign?: string };
  geo?: { country?: string; region?: string };
  ua?: { device?: string; os?: string; browser?: string };
  vw?: string;
};

export type KN = { k: string; n: number };

export type Filter = { page?: string; country?: string; device?: string; channel?: string; referrer?: string };

// ---------- small helpers ----------

/** Start of an IST day ("2026-12-16") as a Date. */
export const dayStart = (day: string) => new Date(`${day}T00:00:00+05:30`);
export const istDayOf = (d: Date) => new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);
const istHour = (d: Date) => new Date(d.getTime() + 5.5 * 3_600_000).getUTCHours();
export const addDays = (day: string, n: number) => istDayOf(new Date(dayStart(day).getTime() + n * DAY_MS));

function quantile(values: number[], q: number) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(q * s.length) - 1))]; // nearest rank
}
const median = (v: number[]) => quantile(v, 0.5);

/** At most `max` values, evenly spread over a sorted list, so percentiles survive. */
function evenSample(sorted: number[], max: number) {
  if (sorted.length <= max) return sorted;
  return Array.from({ length: max }, (_, i) => sorted[Math.floor((i * sorted.length) / max)]);
}

class Counter {
  private m = new Map<string, number>();
  add(k: string | undefined, n = 1) {
    if (k === undefined || k === "") return;
    this.m.set(k, (this.m.get(k) ?? 0) + n);
  }
  /** Sorted by count, then key, so the output is stable. */
  top(limit = TOP): KN[] {
    return [...this.m]
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
      .slice(0, limit)
      .map(([k, n]) => ({ k, n }));
  }
}

const group = <T, K>(items: T[], key: (t: T) => K) => {
  const m = new Map<K, T[]>();
  for (const t of items) {
    const k = key(t);
    const list = m.get(k);
    if (list) list.push(t);
    else m.set(k, [t]);
  }
  return m;
};

// Props worth counting per event (strings, plus a few small numbers). Free
// numbers like engaged_s or value would only add noise.
const COUNTED_NUMBERS = new Set(["position", "depth", "page", "block", "on"]);

// ---------- the summary ----------

export type DaySummary = ReturnType<typeof computeDay>;

export const RAW_PROJECTION = { _id: 0, ts: 1, m: 1, route: 1, pv: 1, v: 1, at_s: 1, props: 1, ref: 1, utm: 1, geo: 1, ua: 1, vw: 1 };

/** Every daily_* document for one IST day, from raw_events. Writes nothing. */
export async function summarizeDay(db: Db, day: string) {
  const start = dayStart(day);
  const end = new Date(start.getTime() + DAY_MS);
  const raw = db.collection<Raw>("raw_events");
  const projection = RAW_PROJECTION;
  const events = await raw.find({ ts: { $gte: start, $lt: end } }, { projection }).toArray();
  // Late events of page views that began today (reads that ran past midnight).
  const pvs = new Set(events.filter((e) => e.m.n === "pageview").map((e) => e.pv));
  if (pvs.size) {
    const spill = await raw
      .find({ ts: { $gte: end, $lt: new Date(end.getTime() + SPILL_MS) }, pv: { $in: [...pvs] } }, { projection })
      .toArray();
    events.push(...spill.filter((e) => e.m.n !== "pageview"));
  }
  return computeDay(day, events);
}

/** All summaries for one day's events; with a filter, only the matching visits count. */
export function computeDay(day: string, events: Raw[], filter?: Filter) {
  events.sort((a, b) => a.ts.getTime() - b.ts.getTime());

  // --- page views ---
  type PV = Raw & { engaged: number; total: number; scroll: number; engagedSeen: boolean };
  const pageviews = new Map<string, PV>();
  for (const e of events) {
    if (e.m.n === "pageview" && !pageviews.has(e.pv)) {
      pageviews.set(e.pv, { ...e, engaged: 0, total: 0, scroll: 0, engagedSeen: false });
    }
  }
  for (const e of events) {
    if (e.m.n !== "engagement") continue;
    const p = pageviews.get(e.pv);
    if (!p) continue; // its page view began on another day
    p.engagedSeen = true;
    p.engaged = Math.max(p.engaged, Number(e.props?.engaged_s) || 0);
    p.total = Math.max(p.total, Number(e.props?.total_s) || 0);
    p.scroll = Math.max(p.scroll, Number(e.props?.max_scroll) || 0);
  }
  let pvList = [...pageviews.values()];
  // Other events only count if their page view is today's.
  let own = events.filter((e) => e.m.n !== "pageview" && e.m.n !== "engagement" && pageviews.has(e.pv));

  // --- visits ---
  type Visit = { v: string; pvs: PV[] };
  let visits: Visit[] = [];
  for (const [v, list] of group(pvList, (p) => p.v)) {
    let cur: Visit | null = null;
    let lastEnd = 0;
    for (const p of list) {
      const t = p.ts.getTime();
      if (!cur || t - lastEnd >= VISIT_GAP_MS) {
        cur = { v, pvs: [] };
        visits.push(cur);
      }
      cur.pvs.push(p);
      lastEnd = Math.max(lastEnd, t + p.total * 1000);
    }
  }
  const entryRef = (x: Visit) => x.pvs.find((p) => p.ref)?.ref;
  if (filter && Object.values(filter).some(Boolean)) {
    const f = filter;
    visits = visits.filter((x) => {
      const first = x.pvs[0];
      const ref = entryRef(x);
      return (
        (!f.country || (first.geo?.country ?? "unknown") === f.country) &&
        (!f.device || first.ua?.device === f.device) &&
        (!f.channel || (ref?.channel ?? "direct") === f.channel) &&
        (!f.referrer || ref?.domain === f.referrer) &&
        (!f.page || x.pvs.some((p) => p.m.path === f.page))
      );
    });
    const kept = new Set(visits.flatMap((x) => x.pvs.map((p) => p.pv)));
    pvList = pvList.filter((p) => kept.has(p.pv));
    own = own.filter((e) => kept.has(e.pv));
  }
  const entryOf = new Set(visits.map((x) => x.pvs[0].pv));
  const exitOf = new Set(visits.map((x) => x.pvs[x.pvs.length - 1].pv));
  const isBounce = (x: Visit) => x.pvs.length === 1 && x.pvs[0].engaged < BOUNCE_S;

  // --- site ---
  const firstOfVisitor = [...group(pvList, (p) => p.v).values()].map((l) => l[0]);
  const by = (f: (p: PV) => string | undefined) => {
    const c = new Counter();
    for (const p of firstOfVisitor) c.add(f(p));
    return c.top();
  };
  const channels = new Counter();
  const referrers = new Counter();
  const campaigns = new Counter();
  const visitOfEntry = new Map<string, Visit>();
  for (const x of visits) {
    const ref = entryRef(x);
    channels.add(ref?.channel ?? "direct");
    referrers.add(ref?.domain);
    const utm = x.pvs.find((p) => p.utm)?.utm;
    if (utm) campaigns.add([utm.source ?? "-", utm.medium ?? "-", utm.campaign ?? "-"].join(" / "));
    visitOfEntry.set(x.pvs[0].pv, x);
  }
  const bucket = (s: number) => ENGAGED_BUCKETS.filter((b) => s >= b).length;
  const hist = [0, 0, 0, 0, 0, 0];
  const hoursPv = Array<number>(24).fill(0);
  const hoursV = Array.from({ length: 24 }, () => new Set<string>());
  for (const p of pvList) {
    if (p.engagedSeen) hist[bucket(p.engaged)]++;
    const h = istHour(p.ts);
    hoursPv[h]++;
    hoursV[h].add(p.v);
  }
  const engagedVals = pvList.filter((p) => p.engagedSeen).map((p) => p.engaged);
  const site = {
    day,
    pageviews: pvList.length,
    visitors: firstOfVisitor.length,
    visits: visits.length,
    bounces: visits.filter(isBounce).length,
    engaged_s: engagedVals.reduce((a, b) => a + b, 0),
    engaged_n: engagedVals.length,
    engaged_med_s: median(engagedVals),
    countries: by((p) => p.geo?.country ?? "unknown"),
    regions: by((p) => (p.geo?.country && p.geo.region ? `${p.geo.country}-${p.geo.region}` : undefined)),
    languages: by((p) => (typeof p.props?.lang === "string" ? p.props.lang : undefined)),
    devices: by((p) => p.ua?.device),
    os: by((p) => p.ua?.os),
    browsers: by((p) => p.ua?.browser),
    viewports: by((p) => p.vw),
    channels: channels.top(),
    referrers: referrers.top(50),
    campaigns: campaigns.top(),
    engaged_hist: hist,
    hours: { pageviews: hoursPv, visitors: hoursV.map((x) => x.size) },
  };

  // --- pages ---
  const pages = [...group(pvList, (p) => p.m.path)].map(([path, list]) => {
    const eng = list.filter((p) => p.engagedSeen);
    const refs = new Counter();
    const chans = new Counter();
    let bounces = 0;
    for (const p of list) {
      const visit = visitOfEntry.get(p.pv);
      if (!visit) continue;
      const ref = entryRef(visit);
      refs.add(ref?.domain);
      chans.add(ref?.channel ?? "direct");
      if (isBounce(visit)) bounces++;
    }
    return {
      day,
      path,
      route: list[0].route,
      pageviews: list.length,
      visitors: new Set(list.map((p) => p.v)).size,
      entries: list.filter((p) => entryOf.has(p.pv)).length,
      exits: list.filter((p) => exitOf.has(p.pv)).length,
      bounces,
      engaged_s: eng.reduce((a, p) => a + p.engaged, 0),
      engaged_n: eng.length,
      engaged_med_s: median(eng.map((p) => p.engaged)),
      scroll_med: median(eng.map((p) => p.scroll)),
      referrers: refs.top(),
      channels: chans.top(),
    };
  });

  // --- posts ---
  const ownByPath = group(own, (e) => e.m.path);
  const pvsByPath = group(pvList, (p) => p.m.path);
  const countBy = (list: Raw[], key: (e: Raw) => string | undefined) => {
    const c = new Counter();
    for (const e of list) c.add(key(e));
    return c.top();
  };
  const posts = pages
    .filter((p) => p.route === "/blog/[slug]")
    .map((p) => {
      const ev = ownByPath.get(p.path) ?? [];
      const pvOf = (n: string, f: (e: Raw) => boolean = () => true) =>
        new Set(ev.filter((e) => e.m.n === n && f(e)).map((e) => e.pv));
      const depth: Record<string, number> = {};
      const depthAt: Record<string, number> = {};
      for (const d of [25, 50, 75, 100]) {
        const hits = ev.filter((e) => e.m.n === "read_depth" && e.props?.depth === d);
        // first time each page view reached it
        const firstAt = [...group(hits, (e) => e.pv).values()].map((l) => Math.min(...l.map((e) => e.at_s)));
        depth[`d${d}`] = firstAt.length;
        depthAt[`d${d}`] = median(firstAt);
      }
      return {
        day,
        slug: p.path.slice("/blog/".length),
        views: p.pageviews,
        visitors: p.visitors,
        reads: pvOf("read_complete").size,
        depth,
        depth_at_s: depthAt,
        engaged_med_s: p.engaged_med_s,
        toc: ev.filter((e) => e.m.n === "toc_click").length,
        copies: ev.filter((e) => e.m.n === "code_copy").length,
        outbound: ev.filter((e) => e.m.n === "outbound").length,
        related: ev.filter((e) => e.m.n === "related_click").length,
        engaged_hist: (pvsByPath.get(p.path) ?? []).reduce((h, x) => {
          if (x.engagedSeen) h[bucket(x.engaged)]++;
          return h;
        }, [0, 0, 0, 0, 0, 0]),
        toc_by: countBy(
          ev.filter((e) => e.m.n === "toc_click"),
          (e) => String(e.props?.target ?? "").split("#")[1],
        ),
        copies_by: countBy(
          ev.filter((e) => e.m.n === "code_copy"),
          (e) => `${e.props?.block}${e.props?.lang ? ` (${e.props.lang})` : ""}`,
        ),
        outbound_by: countBy(
          ev.filter((e) => e.m.n === "outbound"),
          (e) => (e.props?.domain ? `${e.props.domain}${e.props.path && e.props.path !== "/" ? e.props.path : ""}` : undefined),
        ),
        related_by: countBy(
          ev.filter((e) => e.m.n === "related_click"),
          (e) => String(e.props?.target ?? "").replace(/^\/blog\//, "") || undefined,
        ),
      };
    });

  // --- events (everything except page views, engagement and vitals) ---
  const eventDocs = [...group(own.filter((e) => e.m.n !== "vitals"), (e) => e.m.n)].map(([n, list]) => {
    const perKey = new Map<string, Counter>();
    const at_hist = [0, 0, 0, 0, 0, 0];
    const add = (key: string, val: string) => {
      if (!perKey.has(key)) perKey.set(key, new Counter());
      perKey.get(key)!.add(val);
    };
    for (const e of list) {
      at_hist[bucket(e.at_s)]++;
      add("_path", e.m.path);
      if (n === "not_found") add("_path_ref", `${e.m.path}\u0000${e.props?.ref ?? ""}`);
      for (const [key, val] of Object.entries(e.props ?? {})) {
        if (typeof val === "number" && !COUNTED_NUMBERS.has(key)) continue;
        add(key, String(val));
      }
    }
    const top_props = [...perKey]
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .flatMap(([key, c]) => c.top().map((x) => ({ key, ...x })));
    return { day, n, count: list.length, visitors: new Set(list.map((e) => e.v)).size, top_props, at_hist };
  });

  // --- searches ---
  type S = { count: number; zero_results: number; selects: number };
  const searches = new Map<string, S>();
  const s = (source: string, q: string) => {
    const key = `${source}\u0000${q}`;
    if (!searches.has(key)) searches.set(key, { count: 0, zero_results: 0, selects: 0 });
    return searches.get(key)!;
  };
  for (const e of own) {
    const q = e.props?.q;
    if (typeof q !== "string") continue;
    if (e.m.n === "search") {
      const r = s("blog", q);
      r.count++;
      if (Number(e.props?.results) === 0) r.zero_results++;
    } else if (e.m.n === "search_select") s("blog", q).selects++;
    else if (e.m.n === "palette_select") {
      const r = s("palette", q);
      r.count++;
      r.selects++;
    }
  }
  const searchDocs = [...searches].map(([key, v]) => {
    const [source, q] = key.split("\u0000");
    return { day, source, q, ...v };
  });

  // --- Web Vitals (p75, as Google reports them) ---
  const vitals = own.filter((e) => e.m.n === "vitals");
  const vitalDocs = [...group(vitals, (e) => `${e.route}\u0000${e.props?.metric}`)].map(([key, list]) => {
    const [route, metric] = key.split("\u0000");
    const rating = (r: string) => list.filter((e) => e.props?.rating === r).length;
    return {
      day,
      route,
      metric,
      n: list.length,
      p75: quantile(list.map((e) => Number(e.props?.value) || 0), 0.75),
      values: evenSample(list.map((e) => Number(e.props?.value) || 0).sort((a, b) => a - b), MAX_VITAL_VALUES),
      good: rating("good"),
      needs_improvement: rating("needs-improvement"),
      poor: rating("poor"),
    };
  });

  return { day, events: events.length, site, pages, posts, eventDocs, searchDocs, vitalDocs };
}

// ---------- writing ----------

/** Replace each document by its key; drop that day's documents no longer produced. */
async function replaceDay(db: Db, coll: string, day: string, docs: Document[], keys: string[]) {
  const c = db.collection(coll);
  const ops: AnyBulkWriteOperation[] = docs.map((d) => {
    const filter = Object.fromEntries(keys.map((k) => [k, d[k]]));
    return { replaceOne: { filter, replacement: d, upsert: true } };
  });
  if (ops.length) await c.bulkWrite(ops, { ordered: false });
  const kept = docs.map((d) => Object.fromEntries(keys.filter((k) => k !== "day").map((k) => [k, d[k]])));
  await c.deleteMany({ day, ...(kept.length ? { $nor: kept } : {}) });
}

export async function writeDay(db: Db, s: DaySummary) {
  // Independent collections: write them together. rollup_state goes last, so
  // a day only counts as done once all of its summaries are in.
  await Promise.all([
    db.collection("daily_site").replaceOne({ day: s.day }, s.site, { upsert: true }),
    replaceDay(db, "daily_pages", s.day, s.pages, ["day", "path"]),
    replaceDay(db, "daily_posts", s.day, s.posts, ["day", "slug"]),
    replaceDay(db, "daily_events", s.day, s.eventDocs, ["day", "n"]),
    replaceDay(db, "daily_search", s.day, s.searchDocs, ["day", "source", "q"]),
    replaceDay(db, "daily_vitals", s.day, s.vitalDocs, ["day", "route", "metric"]),
  ]);
  await db
    .collection<{ _id: string }>("rollup_state")
    .replaceOne(
      { _id: s.day },
      { day: s.day, doneAt: new Date(), events: s.events, version: ROLLUP_VERSION },
      { upsert: true },
    );
}

/** Summarise one finished day (or rebuild it). Safe to run any number of times. */
export async function rollupDay(db: Db, day: string) {
  const s = await summarizeDay(db, day);
  await writeDay(db, s);
  return s;
}

// ---------- lazy catch-up ----------

/**
 * Rolls up every finished IST day after the last one summarised (or from the
 * first raw event), up to yesterday, then rebuilds days summarised by an older
 * ROLLUP_VERSION whose raw events still exist. At most 31 days per call, in
 * order, so a call cut short resumes where it stopped.
 */
export async function catchUp(db: Db, now = new Date()) {
  const today = istDayOf(now);
  const state = db.collection<{ _id: string; day: string; version: number }>("rollup_state");
  const oldest = addDays(today, -(RAW_TTL_DAYS - 1));
  // Both lookups at once: one round trip instead of two.
  const [last, outdated] = await Promise.all([
    state.find({}, { sort: { day: -1 }, limit: 1, projection: { day: 1 } }).next(),
    state.find({ version: { $lt: ROLLUP_VERSION }, day: { $gte: oldest } }, { sort: { day: 1 }, projection: { day: 1 } }).toArray(),
  ]);
  let from: string | undefined = last ? addDays(last.day, 1) : undefined;
  const days: string[] = [];
  if (!from) {
    const first = await db.collection<Raw>("raw_events").find({}, { sort: { ts: 1 }, limit: 1, projection: { ts: 1 } }).next();
    if (first) from = istDayOf(first.ts);
  }
  if (from) for (let d = from; d < today; d = addDays(d, 1)) days.push(d);
  days.push(...outdated.map((d) => d.day));
  const batch = days.slice(0, MAX_DAYS_PER_CALL);
  for (const d of batch) await rollupDay(db, d);
  return { done: batch, remaining: days.length - batch.length };
}
