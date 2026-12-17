import "server-only";

import type { Db } from "mongodb";
import { cache } from "react";

import { addDays, istToday, MAX_FILTERED_DAYS, type Filters, type Range } from "@/lib/admin/range";
import {
  catchUp,
  computeDay,
  dayStart,
  istDayOf,
  RAW_PROJECTION,
  summarizeDay,
  type DaySummary,
  type KN,
  type Raw,
} from "@/lib/server/analytics/rollup";
import { verifySession } from "@/lib/server/auth/dal";

// Dashboard data (analytics_roadmap.md section 10). Every exported function
// checks the session itself.
//
// Without filters: finished days come from the daily_* summaries, today is
// worked out live from raw_events. With filters: every day is recomputed
// from raw_events with the filter (computeDay), up to MAX_FILTERED_DAYS.
// Both paths produce the same per-day parts and go through one merge, so the
// numbers agree.

type Site = DaySummary["site"];
type Page = DaySummary["pages"][number];
type Post = DaySummary["posts"][number];
type EventDoc = DaySummary["eventDocs"][number];
type SearchDoc = DaySummary["searchDocs"][number];
type VitalDoc = DaySummary["vitalDocs"][number];
/** Everything summarised for one day (from daily_* or computed from raw events). */
type Parts = {
  day: string;
  site: Site;
  pages: Page[];
  posts: Post[];
  events: EventDoc[];
  searches: SearchDoc[];
  vitals: VitalDoc[];
};

const LISTS = [
  "countries",
  "regions",
  "languages",
  "devices",
  "os",
  "browsers",
  "viewports",
  "channels",
  "referrers",
  "campaigns",
] as const;
type ListKey = (typeof LISTS)[number];

/** Run the lazy rollup once per request. */
// Once a server instance has found the summaries up to date, it skips the
// check for a few minutes (until the IST day changes): saves 2 round trips.
let upToDate: { day: string; at: number } | null = null;
const SKIP_MS = 5 * 60_000;

const ensureRollups = cache(async () => {
  const { db } = await verifySession();
  const today = istToday();
  if (upToDate && upToDate.day === today && Date.now() - upToDate.at < SKIP_MS) return { done: [], remaining: 0 };
  const r = await catchUp(db);
  upToDate = r.remaining === 0 ? { day: today, at: Date.now() } : null;
  return r;
});

const partsOf = (s: DaySummary): Parts => ({
  day: s.day,
  site: s.site,
  pages: s.pages,
  posts: s.posts,
  events: s.eventDocs,
  searches: s.searchDocs,
  vitals: s.vitalDocs,
});

async function unfilteredParts(db: Db, from: string, to: string): Promise<Parts[]> {
  const today = istToday();
  const lastDone = to < today ? to : addDays(today, -1);
  const out: Parts[] = [];
  // Today's live summary runs alongside the finished days, not after them.
  const live = to >= today && from <= today ? summarizeDay(db, today) : null;
  if (from <= lastDone) {
    const q = { day: { $gte: from, $lte: lastDone } };
    const all = <T>(name: string) => db.collection(name).find(q, { projection: { _id: 0 } }).toArray() as Promise<T[]>;
    const [sites, pages, posts, events, searches, vitals] = await Promise.all([
      all<Site>("daily_site"),
      all<Page>("daily_pages"),
      all<Post>("daily_posts"),
      all<EventDoc>("daily_events"),
      all<SearchDoc>("daily_search"),
      all<VitalDoc>("daily_vitals"),
    ]);
    const byDay = <T extends { day: string }>(list: T[]) => {
      const m = new Map<string, T[]>();
      for (const x of list) (m.get(x.day) ?? m.set(x.day, []).get(x.day)!).push(x);
      return m;
    };
    const [pagesBy, postsBy, eventsBy, searchesBy, vitalsBy] = [byDay(pages), byDay(posts), byDay(events), byDay(searches), byDay(vitals)];
    for (const site of sites) {
      out.push({
        day: site.day,
        site,
        pages: pagesBy.get(site.day) ?? [],
        posts: postsBy.get(site.day) ?? [],
        events: eventsBy.get(site.day) ?? [],
        searches: searchesBy.get(site.day) ?? [],
        vitals: vitalsBy.get(site.day) ?? [],
      });
    }
  }
  if (live) out.push(partsOf(await live));
  return out;
}

async function filteredParts(db: Db, from: string, to: string, filters: Filters): Promise<Parts[]> {
  const start = dayStart(from);
  const end = new Date(dayStart(to).getTime() + 86_400_000 + 6 * 3_600_000); // + late events
  const events = await db
    .collection<Raw>("raw_events")
    .find({ ts: { $gte: start, $lt: end } }, { projection: RAW_PROJECTION })
    .toArray();
  // Each event goes to the day its page view began.
  const pvDay = new Map<string, string>();
  for (const e of events) if (e.m.n === "pageview" && !pvDay.has(e.pv)) pvDay.set(e.pv, istDayOf(e.ts));
  const perDay = new Map<string, typeof events>();
  for (const e of events) {
    const d = pvDay.get(e.pv);
    if (!d || d < from || d > to) continue;
    (perDay.get(d) ?? perDay.set(d, []).get(d)!).push(e);
  }
  return [...perDay].map(([day, list]) => partsOf(computeDay(day, list, filters)));
}

// ---------- merging ----------

function mergeKN(lists: KN[][], limit = 50): KN[] {
  const m = new Map<string, number>();
  for (const l of lists) for (const { k, n } of l ?? []) m.set(k, (m.get(k) ?? 0) + n);
  return [...m]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, limit)
    .map(([k, n]) => ({ k, n }));
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + (b || 0), 0);

export type DayPoint = { day: string; pageviews: number; visitors: number; visits: number };
export type Totals = {
  pageviews: number;
  visitors: number;
  visits: number;
  bounces: number;
  engaged_s: number;
  engaged_n: number;
  reads: number;
};
export type PageRow = {
  path: string;
  route: string;
  pageviews: number;
  visitors: number;
  entries: number;
  exits: number;
  bounces: number;
  engaged_s: number;
  engaged_n: number;
  referrers: KN[];
  channels: KN[];
};

function merge(days: string[], parts: Parts[]) {
  const byDay = new Map(parts.map((p) => [p.day, p]));
  const series: DayPoint[] = days.map((day) => {
    const s = byDay.get(day)?.site;
    return { day, pageviews: s?.pageviews ?? 0, visitors: s?.visitors ?? 0, visits: s?.visits ?? 0 };
  });
  const sites = parts.map((p) => p.site);
  const totals: Totals = {
    pageviews: sum(sites.map((s) => s.pageviews)),
    visitors: sum(sites.map((s) => s.visitors)),
    visits: sum(sites.map((s) => s.visits)),
    bounces: sum(sites.map((s) => s.bounces)),
    engaged_s: sum(sites.map((s) => s.engaged_s)),
    engaged_n: sum(sites.map((s) => s.engaged_n)),
    reads: sum(parts.flatMap((p) => p.posts.map((x) => x.reads))),
  };
  const lists = Object.fromEntries(
    LISTS.map((k) => [k, mergeKN(sites.map((s) => (s as Partial<Record<ListKey, KN[]>>)[k] ?? []), 100)]),
  ) as Record<ListKey, KN[]>;
  const hist = [0, 0, 0, 0, 0, 0];
  const hours = { pageviews: Array<number>(24).fill(0), visitors: Array<number>(24).fill(0) };
  for (const s of sites) {
    s.engaged_hist?.forEach((n, i) => (hist[i] += n));
    s.hours?.pageviews.forEach((n, i) => (hours.pageviews[i] += n));
    s.hours?.visitors.forEach((n, i) => (hours.visitors[i] += n));
  }
  const pageMap = new Map<string, PageRow & { _ref: KN[][]; _ch: KN[][] }>();
  for (const p of parts.flatMap((x) => x.pages)) {
    let r = pageMap.get(p.path);
    if (!r) {
      r = { path: p.path, route: p.route, pageviews: 0, visitors: 0, entries: 0, exits: 0, bounces: 0, engaged_s: 0, engaged_n: 0, referrers: [], channels: [], _ref: [], _ch: [] };
      pageMap.set(p.path, r);
    }
    r.pageviews += p.pageviews;
    r.visitors += p.visitors;
    r.entries += p.entries;
    r.exits += p.exits;
    r.bounces += p.bounces ?? 0;
    r.engaged_s += p.engaged_s;
    r.engaged_n += p.engaged_n;
    r._ref.push(p.referrers ?? []);
    r._ch.push(p.channels ?? []);
  }
  const pages: PageRow[] = [...pageMap.values()]
    .map(({ _ref, _ch, ...r }) => ({ ...r, referrers: mergeKN(_ref, 10), channels: mergeKN(_ch, 10) }))
    .sort((a, b) => b.pageviews - a.pageviews || (a.path < b.path ? -1 : 1));
  const sections = mergeKN(
    parts.map(
      (p) =>
        p.events
          .find((e) => e.n === "section_view")
          ?.top_props.filter((x) => x.key === "section")
          .map(({ k, n }) => ({ k, n })) ?? [],
    ),
  );
  return { series, totals, lists, hist, hours, pages, sections };
}

export type Report = ReturnType<typeof merge> & {
  parts: Parts[];
  days: string[];
  range: { from: string; to: string };
  clamped: boolean;
  catchUp: { done: number; remaining: number };
};

const hasFilters = (f: Filters) => Object.values(f).some(Boolean);

const loadReport = cache(async (from: string, to: string, filtersKey: string): Promise<Report> => {
  const { db } = await verifySession();
  const rollup = await ensureRollups();
  const filters = JSON.parse(filtersKey) as Filters;
  let clamped = false;
  if (hasFilters(filters)) {
    const minFrom = addDays(to, -(MAX_FILTERED_DAYS - 1));
    if (from < minFrom) {
      from = minFrom;
      clamped = true;
    }
  }
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  const parts = hasFilters(filters) ? await filteredParts(db, from, to, filters) : await unfilteredParts(db, from, to);
  return {
    ...merge(days, parts),
    parts,
    days,
    range: { from, to },
    clamped,
    catchUp: { done: rollup.done.length, remaining: rollup.remaining },
  };
});

/** The range and the previous period of the same length, with the same filters. */
export async function getReport(range: Range, filters: Filters) {
  const key = JSON.stringify(filters);
  const [current, previous] = await Promise.all([
    loadReport(range.from, range.to, key),
    loadReport(range.prevFrom, range.prevTo, key),
  ]);
  return { current, previous };
}

// ---------- live ----------

export async function getLive() {
  const { db } = await verifySession();
  const now = Date.now();
  const since = new Date(now - 30 * 60_000);
  const events = await db
    .collection<{
      ts: Date;
      m: { n: string; path: string };
      v: string;
      pv: string;
      props?: Record<string, string | number>;
      geo?: { country?: string };
      ua?: { device?: string; browser?: string };
      ref?: { domain?: string; channel?: string };
    }>("raw_events")
    .find({ ts: { $gte: since } }, { projection: { _id: 0, ts: 1, m: 1, v: 1, pv: 1, props: 1, geo: 1, ua: 1, ref: 1 }, sort: { ts: -1 }, limit: 2000 })
    .toArray();
  const active = new Set(events.filter((e) => e.ts.getTime() > now - 5 * 60_000).map((e) => e.v));
  // Where each visitor of the last 30 minutes is now: their latest page view.
  const latest = new Map<string, string>();
  for (const e of events) if (e.m.n === "pageview" && !latest.has(e.v)) latest.set(e.v, e.m.path);
  const pagesNow = mergeKN([[...latest.values()].map((k) => ({ k, n: 1 }))], 20);
  const props = (p?: Record<string, string | number>) =>
    Object.entries(p ?? {})
      .filter(([k]) => !["lang", "vw"].includes(k))
      .slice(0, 4)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
  return {
    active: active.size,
    visitors30: new Set(events.map((e) => e.v)).size,
    pageviews30: events.filter((e) => e.m.n === "pageview").length,
    pagesNow,
    stream: events.slice(0, 60).map((e) => ({
      ts: e.ts,
      n: e.m.n,
      path: e.m.path,
      country: e.geo?.country,
      device: e.ua?.device,
      detail: e.m.n === "pageview" ? (e.ref?.domain ?? e.ref?.channel ?? "") : props(e.props),
    })),
  };
}
