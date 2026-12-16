import "server-only";

import type { Filters, Range } from "@/lib/admin/range";
import { getAllPosts } from "@/lib/blog";
import type { KN } from "@/lib/server/analytics/rollup";
import { verifySession } from "@/lib/server/auth/dal";

import { getReport } from "./report";
import { getSessions } from "./sessions";

// Phase 6 screens: blog, one post, events, searches, performance, settings.
// Everything is merged from the same per-day parts as the Phase 5 screens
// (report.ts), so filters and ranges behave the same everywhere. Every
// function checks the session (getReport does, the others call verifySession).

const sum = (xs: number[]) => xs.reduce((a, b) => a + (b || 0), 0);

export function mergeKN(lists: (KN[] | undefined)[], limit = 50): KN[] {
  const m = new Map<string, number>();
  for (const l of lists) for (const { k, n } of l ?? []) m.set(k, (m.get(k) ?? 0) + n);
  return [...m]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, limit)
    .map(([k, n]) => ({ k, n }));
}

const addHist = (hists: (number[] | undefined)[]) => {
  const h = [0, 0, 0, 0, 0, 0];
  for (const x of hists) x?.forEach((n, i) => (h[i] += n || 0));
  return h;
};

type Reports = Awaited<ReturnType<typeof getReport>>;
type Report = Reports["current"];

const DEPTHS = ["d25", "d50", "d75", "d100"] as const;

// ---------- blog ----------

function postStats(r: Report, slug: string) {
  const path = `/blog/${slug}`;
  const rows = r.parts.flatMap((p) => p.posts.filter((x) => x.slug === slug));
  const pages = r.parts.flatMap((p) => p.pages.filter((x) => x.path === path));
  const views = sum(rows.map((x) => x.views));
  const depth = Object.fromEntries(DEPTHS.map((d) => [d, sum(rows.map((x) => x.depth?.[d] ?? 0))])) as Record<(typeof DEPTHS)[number], number>;
  // Time to reach each depth: the daily medians, weighted by how many got there.
  const depthAt = Object.fromEntries(
    DEPTHS.map((d) => {
      const w = sum(rows.map((x) => x.depth?.[d] ?? 0));
      return [d, w ? sum(rows.map((x) => (x.depth_at_s?.[d] ?? 0) * (x.depth?.[d] ?? 0))) / w : 0];
    }),
  ) as Record<(typeof DEPTHS)[number], number>;
  // Average furthest depth per view: each view counts at the deepest marker it reached.
  const avgDepth = views
    ? (25 * (depth.d25 - depth.d50) + 50 * (depth.d50 - depth.d75) + 75 * (depth.d75 - depth.d100) + 100 * depth.d100) / views
    : 0;
  const engaged_s = sum(pages.map((x) => x.engaged_s));
  const engaged_n = sum(pages.map((x) => x.engaged_n));
  return {
    slug,
    views,
    visitors: sum(rows.map((x) => x.visitors)),
    reads: sum(rows.map((x) => x.reads)),
    avgEngaged: engaged_n ? engaged_s / engaged_n : 0,
    avgDepth,
    depth,
    depthAt,
    toc: sum(rows.map((x) => x.toc)),
    copies: sum(rows.map((x) => x.copies)),
    outbound: sum(rows.map((x) => x.outbound)),
    related: sum(rows.map((x) => x.related)),
    channels: mergeKN(pages.map((x) => x.channels), 10),
    referrers: mergeKN(pages.map((x) => x.referrers), 20),
    hist: addHist(rows.map((x) => x.engaged_hist)),
    toc_by: mergeKN(rows.map((x) => x.toc_by), 30),
    copies_by: mergeKN(rows.map((x) => x.copies_by), 30),
    outbound_by: mergeKN(rows.map((x) => x.outbound_by), 30),
    related_by: mergeKN(rows.map((x) => x.related_by), 30),
    series: r.days.map((day) => ({
      day,
      views: sum(r.parts.filter((p) => p.day === day).flatMap((p) => p.posts.filter((x) => x.slug === slug).map((x) => x.views))),
    })),
  };
}

/** One row per published post (including posts nobody has read yet in this range). */
export async function getBlog(range: Range, filters: Filters) {
  const { current, previous } = await getReport(range, filters);
  const known = await getAllPosts();
  const slugs = new Set([
    ...known.map((p) => p.slug),
    ...current.parts.flatMap((p) => p.posts.map((x) => x.slug)),
  ]);
  const title = new Map(known.map((p) => [p.slug, p.title]));
  const rows = [...slugs].map((slug) => ({
    ...postStats(current, slug),
    title: title.get(slug) ?? slug,
    published: title.has(slug),
    prevViews: postStats(previous, slug).views,
  }));
  rows.sort((a, b) => b.views - a.views || (a.title < b.title ? -1 : 1));
  return { rows, clamped: current.clamped, totals: current.totals };
}

export async function getPostDetail(range: Range, filters: Filters, slug: string) {
  const { current, previous } = await getReport(range, filters);
  const known = (await getAllPosts()).find((p) => p.slug === slug);
  const stats = postStats(current, slug);
  const prev = postStats(previous, slug);
  return {
    ...stats,
    title: known?.title ?? slug,
    readingMinutes: known?.readingMinutes,
    exists: !!known || stats.views > 0,
    prev: { views: prev.views, visitors: prev.visitors, reads: prev.reads, avgEngaged: prev.avgEngaged, series: prev.series },
    clamped: current.clamped,
  };
}

// ---------- events ----------

export async function getEvents(range: Range, filters: Filters) {
  const { current, previous } = await getReport(range, filters);
  const byName = new Map<string, { count: number; visitors: number; props: Map<string, KN[][]>; at: number[][]; perDay: Map<string, number> }>();
  for (const p of current.parts) {
    for (const e of p.events) {
      let r = byName.get(e.n);
      if (!r) byName.set(e.n, (r = { count: 0, visitors: 0, props: new Map(), at: [], perDay: new Map() }));
      r.count += e.count;
      r.visitors += e.visitors;
      r.perDay.set(p.day, (r.perDay.get(p.day) ?? 0) + e.count);
      r.at.push(e.at_hist ?? []);
      const keys = new Map<string, KN[]>();
      for (const t of e.top_props ?? []) (keys.get(t.key) ?? keys.set(t.key, []).get(t.key)!).push({ k: t.k, n: t.n });
      for (const [k, list] of keys) (r.props.get(k) ?? r.props.set(k, []).get(k)!).push(list);
    }
  }
  const prevCount = new Map<string, number>();
  for (const p of previous.parts) for (const e of p.events) prevCount.set(e.n, (prevCount.get(e.n) ?? 0) + e.count);
  const rows = [...byName].map(([n, r]) => ({
    n,
    count: r.count,
    visitors: r.visitors,
    prev: prevCount.get(n) ?? 0,
    share: current.totals.visitors ? r.visitors / current.totals.visitors : 0,
    series: current.days.map((day) => ({ day, value: r.perDay.get(day) ?? 0 })),
    props: [...r.props]
      .filter(([k]) => k !== "_path_ref")
      .map(([key, lists]) => ({ key, values: mergeKN(lists, 25) }))
      .sort((a, b) => (a.key === "_path" ? 1 : b.key === "_path" ? -1 : a.key < b.key ? -1 : 1)),
    at: addHist(r.at),
  }));
  rows.sort((a, b) => b.count - a.count || (a.n < b.n ? -1 : 1));
  return { rows, visitors: current.totals.visitors, clamped: current.clamped };
}

// ---------- searches ----------

export async function getSearches(range: Range, filters: Filters) {
  const { current } = await getReport(range, filters);
  const merged = new Map<string, { source: string; q: string; count: number; zero_results: number; selects: number }>();
  for (const p of current.parts) {
    for (const s of p.searches) {
      const key = `${s.source}\u0000${s.q}`;
      const r = merged.get(key) ?? { source: s.source, q: s.q, count: 0, zero_results: 0, selects: 0 };
      r.count += s.count;
      r.zero_results += s.zero_results;
      r.selects += s.selects;
      merged.set(key, r);
    }
  }
  const blog = [...merged.values()].filter((r) => r.source === "blog").sort((a, b) => b.count - a.count || (a.q < b.q ? -1 : 1));
  const events = current.parts.flatMap((p) => p.events);
  const evCount = (n: string) => sum(events.filter((e) => e.n === n).map((e) => e.count));
  const propOf = (n: string, key: string) =>
    mergeKN(
      events.filter((e) => e.n === n).map((e) => (e.top_props ?? []).filter((t) => t.key === key).map(({ k, n: c }) => ({ k, n: c }))),
      30,
    );
  return {
    blog,
    zero: blog.filter((r) => r.zero_results > 0).sort((a, b) => b.zero_results - a.zero_results),
    searches: sum(blog.map((r) => r.count)),
    selects: sum(blog.map((r) => r.selects)),
    tags: propOf("tag_filter", "tag"),
    pageChanges: propOf("page_change", "page"),
    palette: {
      opens: evCount("palette_open"),
      selects: evCount("palette_select"),
      commands: propOf("palette_select", "command"),
      via: propOf("palette_open", "via"),
      typed: [...merged.values()].filter((r) => r.source === "palette").sort((a, b) => b.count - a.count).slice(0, 20),
    },
    clamped: current.clamped,
  };
}

// ---------- performance ----------

/** Google's "good" / "poor" thresholds, for the reference lines and labels. */
export const VITAL_LIMITS: Record<string, { good: number; poor: number; unit: "ms" | "" }> = {
  LCP: { good: 2500, poor: 4000, unit: "ms" },
  INP: { good: 200, poor: 500, unit: "ms" },
  CLS: { good: 0.1, poor: 0.25, unit: "" },
  FCP: { good: 1800, poor: 3000, unit: "ms" },
  TTFB: { good: 800, poor: 1800, unit: "ms" },
};

function p75(values: number[]) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil(0.75 * s.length) - 1)];
}

export async function getPerformance(range: Range, filters: Filters) {
  const { current } = await getReport(range, filters);
  const merged = new Map<string, { route: string; metric: string; values: number[]; n: number; good: number; ni: number; poor: number; approx: boolean }>();
  for (const p of current.parts) {
    for (const v of p.vitals) {
      const key = `${v.route}\u0000${v.metric}`;
      const r = merged.get(key) ?? { route: v.route, metric: v.metric, values: [], n: 0, good: 0, ni: 0, poor: 0, approx: false };
      r.n += v.n ?? 0;
      r.good += v.good;
      r.ni += v.needs_improvement;
      r.poor += v.poor;
      if (v.values) r.values.push(...v.values);
      else {
        // Summarised before version 3: only that day's p75 is known.
        r.approx = true;
        r.values.push(...Array(v.n ?? 1).fill(v.p75));
      }
      merged.set(key, r);
    }
  }
  const rows = [...merged.values()].map((r) => ({ ...r, p75: p75(r.values), values: undefined }));
  const notFound = mergeKN(
    current.parts.flatMap((p) => p.events.filter((e) => e.n === "not_found")).map((e) => (e.top_props ?? []).filter((t) => t.key === "_path_ref").map(({ k, n }) => ({ k, n }))),
    100,
  ).map(({ k, n }) => {
    const [path, ref] = k.split("\u0000");
    return { path, ref: ref || null, n };
  });
  return { rows, notFound, clamped: current.clamped };
}

// ---------- settings ----------

export async function getSettings() {
  const { db } = await verifySession();
  const [base, log, stats, rawCount] = await Promise.all([
    getSessions(), // checks the session too; no token hashes
    db
      .collection<{ ts: Date; event: string; device?: string; country?: string; source?: string; sessions?: number }>("auth_log")
      .find({}, { sort: { ts: -1 }, limit: 50, projection: { _id: 0, ts: 1, event: 1, device: 1, country: 1, source: 1, sessions: 1 } })
      .toArray(),
    db.command({ dbStats: 1, scale: 1 }).catch(() => null) as Promise<{ dataSize?: number; storageSize?: number; indexSize?: number } | null>,
    db.collection("raw_events").estimatedDocumentCount(),
  ]);
  return {
    ...base,
    log,
    storage: stats ? { used: (stats.storageSize ?? 0) + (stats.indexSize ?? 0), indexes: stats.indexSize ?? 0, rawEvents: rawCount } : null,
  };
}
