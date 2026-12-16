import Link from "next/link";

import LineChart from "@/components/admin/LineChart";
import { BarList, Card, CHANNEL_LABELS, countryName, duration, Histogram, int, pct, StatTile, Toolbar } from "@/components/admin/parts";
import { withParams, type SearchParams } from "@/lib/admin/range";
import { getLive } from "@/lib/server/admin/report";

import { loadScreen, trendPoints } from "./_lib/load";

export const metadata = { title: "Overview" };

const HIST_LABELS = ["< 10s", "10–30s", "30–60s", "1–3m", "3–10m", "10m +"];

export default async function Overview({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [{ sp, range, filters, current: c, previous: p, filterHref }, live] = await Promise.all([
    loadScreen(searchParams),
    getLive(),
  ]);
  const t = c.totals;
  const pt = p.totals;
  const avg = (x: typeof t) => (x.engaged_n ? x.engaged_s / x.engaged_n : 0);
  const bounce = (x: typeof t) => (x.visits ? x.bounces / x.visits : 0);
  const prevOrNull = (n: number) => n;
  const nothing = t.pageviews === 0;

  return (
    <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-h3">Overview</h1>
          <p className="mt-1 text-sm text-muted">
            {range.label}
            {c.catchUp.done > 0 && `. Summarised ${c.catchUp.done} finished day${c.catchUp.done === 1 ? "" : "s"} just now`}
            {c.catchUp.remaining > 0 && `; ${c.catchUp.remaining} more on the next reload`}
          </p>
        </div>
        <Link href="/admin/live" className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm text-fg hover:border-accent/60">
          <span aria-hidden className={`h-2 w-2 rounded-full ${live.active ? "bg-accent" : "bg-dim"}`} />
          <span className="num">{live.active}</span> <span className="text-muted">on the site now</span>
        </Link>
      </header>

      <Toolbar sp={sp} range={range} filters={filters} clamped={c.clamped} />

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Visitors" value={int(t.visitors)} current={t.visitors} previous={prevOrNull(pt.visitors)} hint="Unique visitors per day, summed over the range" />
        <StatTile label="Page views" value={int(t.pageviews)} current={t.pageviews} previous={prevOrNull(pt.pageviews)} />
        <StatTile label="Visits" value={int(t.visits)} current={t.visits} previous={prevOrNull(pt.visits)} hint="Page views with gaps under 30 minutes" />
        <StatTile label="Avg engaged time" value={duration(avg(t))} current={avg(t)} previous={prevOrNull(avg(pt))} hint="Per page view: tab visible and someone active" />
        <StatTile label="Bounce rate" value={t.visits ? pct(t.bounces, t.visits) : "–"} current={bounce(t)} previous={prevOrNull(bounce(pt))} upIsGood={false} hint="Visits with one page view and under 10 s engaged" />
        <StatTile label="Post reads" value={int(t.reads)} current={t.reads} previous={prevOrNull(pt.reads)} hint="Reached the end of a post after at least 40% of its reading time" />
      </div>

      <Card title={range.days.length === 1 ? "Visitors by hour (IST)" : "Visitors per day"} className="mt-6">
        {nothing ? (
          <p className="py-10 text-center text-sm text-muted">
            No visits in this range yet. Page views appear here within seconds of someone opening the site.
          </p>
        ) : (
          <LineChart
            points={trendPoints(range, c, p, "visitors")}
            metric="Visitors"
            currentLabel={range.label}
            previousLabel="Previous period"
          />
        )}
      </Card>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card title="Top pages" aside={<Link href={`/admin/pages${withParams(sp, {})}`} className="hover:text-fg">All pages</Link>}>
          <BarList
            valueLabel="Page views"
            rows={c.pages.map((r) => ({ key: r.path, label: r.path, value: r.pageviews, href: filterHref("page", r.path) }))}
            empty="Pages appear once someone visits."
          />
        </Card>
        <Card title="Sources" aside="Visits by channel">
          <BarList
            valueLabel="Visits"
            total={t.visits}
            rows={c.lists.channels.map((r) => ({ key: r.k, label: CHANNEL_LABELS[r.k] ?? r.k, value: r.n, href: filterHref("channel", r.k) }))}
            empty="Sources appear with the first visit."
          />
        </Card>
        <Card title="Referrers" aside="Visits from other sites">
          <BarList
            valueLabel="Visits"
            rows={c.lists.referrers.map((r) => ({ key: r.k, label: r.k, value: r.n, href: filterHref("referrer", r.k) }))}
            empty="No visits from other sites in this range. Links from Google, LinkedIn, GitHub and the like show up here."
          />
        </Card>
        <Card title="Countries">
          <BarList
            valueLabel="Visitors"
            total={t.visitors}
            rows={c.lists.countries.map((r) => ({ key: r.k, label: countryName(r.k), value: r.n, href: filterHref("country", r.k) }))}
            empty="Countries come from Vercel's location headers, so they appear on the live site only."
          />
        </Card>
        <Card title="Devices">
          <BarList
            valueLabel="Visitors"
            total={t.visitors}
            rows={c.lists.devices.map((r) => ({ key: r.k, label: r.k[0].toUpperCase() + r.k.slice(1), value: r.n, href: filterHref("device", r.k) }))}
            empty="Devices appear with the first visit."
          />
        </Card>
        <Card title="Engaged time per page view">
          <Histogram
            unit="engaged time per page view"
            bins={c.hist.map((value, i) => ({ label: HIST_LABELS[i], value }))}
            empty="Engaged time is reported when a reader leaves or hides a page."
          />
        </Card>
      </div>
    </>
  );
}
