import { NextResponse, type NextRequest } from "next/server";

import { parseFilters, parseRange, type SearchParams } from "@/lib/admin/range";
import { getBlog, getEvents, getSearches } from "@/lib/server/admin/detail";
import { getReport } from "@/lib/server/admin/report";
import { currentAdmin } from "@/lib/server/auth/dal";

// Data export for a range (and filters): /admin/export?kind=days|pages|posts|events|searches&format=csv|json&range=…
// A route handler is its own entry point, so it checks the session itself.

const KINDS = ["days", "pages", "posts", "events", "searches"] as const;
type Kind = (typeof KINDS)[number];

function csv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    // Quote when needed; defuse spreadsheet formulas.
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n";
}

export async function GET(req: NextRequest) {
  if (!(await currentAdmin())) return new NextResponse("Sign in first.", { status: 401, headers: { "Cache-Control": "no-store" } });
  const sp = Object.fromEntries(req.nextUrl.searchParams) as SearchParams;
  const kind = (KINDS as readonly string[]).includes(String(sp.kind)) ? (sp.kind as Kind) : "days";
  const format = sp.format === "json" ? "json" : "csv";
  const range = parseRange(sp);
  const filters = parseFilters(sp);

  let rows: Record<string, unknown>[];
  if (kind === "days" || kind === "pages") {
    const { current } = await getReport(range, filters);
    rows =
      kind === "days"
        ? current.parts
            .map((p) => ({
              day: p.day,
              visitors: p.site.visitors,
              pageviews: p.site.pageviews,
              visits: p.site.visits,
              bounces: p.site.bounces,
              engaged_s: p.site.engaged_s,
              engaged_n: p.site.engaged_n,
            }))
            .sort((a, b) => (a.day < b.day ? -1 : 1))
        : current.pages.map(({ referrers, channels, ...r }) => ({
            ...r,
            top_referrer: referrers[0]?.k ?? "",
            top_channel: channels[0]?.k ?? "",
          }));
  } else if (kind === "posts") {
    rows = (await getBlog(range, filters)).rows.map((r) => ({
      slug: r.slug,
      title: r.title,
      views: r.views,
      visitors: r.visitors,
      reads: r.reads,
      avg_engaged_s: Math.round(r.avgEngaged),
      avg_depth_pct: Math.round(r.avgDepth),
      toc_clicks: r.toc,
      code_copies: r.copies,
      outbound_clicks: r.outbound,
      related_clicks: r.related,
    }));
  } else if (kind === "events") {
    rows = (await getEvents(range, filters)).rows.map((r) => ({ event: r.n, count: r.count, visitors: r.visitors }));
  } else {
    rows = (await getSearches(range, filters)).blog.map(({ q, count, zero_results, selects }) => ({ query: q, count, zero_results, selects }));
  }

  const name = `analytics-${kind}-${range.from}-to-${range.to}.${format}`;
  const body = format === "json" ? JSON.stringify({ range: { from: range.from, to: range.to }, filters, rows }, null, 2) : csv(rows);
  return new NextResponse(body, {
    headers: {
      "Content-Type": format === "json" ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
