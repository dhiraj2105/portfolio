import Link from "next/link";
import { notFound } from "next/navigation";

import LineChart from "@/components/admin/LineChart";
import { BarList, Card, CHANNEL_LABELS, duration, Empty, Histogram, int, pct, StatTile, TIME_BUCKETS, Toolbar } from "@/components/admin/parts";
import { fmtDay, parseFilters, parseRange, withParams, type SearchParams } from "@/lib/admin/range";
import { getPostDetail } from "@/lib/server/admin/detail";

export const metadata = { title: "Post" };

const SLUG = /^[a-z0-9][a-z0-9-]{0,100}$/;

export default async function PostDetail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { slug } = await params;
  if (!SLUG.test(slug)) notFound();
  const sp = await searchParams;
  const range = parseRange(sp);
  const filters = parseFilters(sp);
  const d = await getPostDetail(range, filters, slug); // checks the session
  if (!d.exists) notFound();
  const back = `/admin/blog${withParams(sp, {})}`;

  const steps = [
    { label: "Opened", value: d.views, at: null as number | null },
    { label: "25% read", value: d.depth.d25, at: d.depthAt.d25 },
    { label: "Half", value: d.depth.d50, at: d.depthAt.d50 },
    { label: "75% read", value: d.depth.d75, at: d.depthAt.d75 },
    { label: "Reached the end", value: d.depth.d100, at: d.depthAt.d100 },
    { label: "Read (time + end)", value: d.reads, at: null },
  ];
  const points = d.series.map((p, i) => ({
    label: fmtDay(p.day),
    value: p.views,
    prev: d.prev.series[i]?.views,
    prevLabel: d.prev.series[i] ? fmtDay(d.prev.series[i].day) : undefined,
  }));

  return (
    <>
      <header className="mb-6">
        <Link href={back} className="text-xs text-muted hover:text-fg">
          <span aria-hidden>← </span>All posts
        </Link>
        <h1 className="type-h3 mt-2">{d.title}</h1>
        <p className="mt-1 text-sm text-muted">
          {range.label}.{" "}
          <a href={`/blog/${slug}`} target="_blank" rel="noopener noreferrer" className="route hover:text-fg">
            /blog/{slug}
          </a>
          {d.readingMinutes ? `, ${d.readingMinutes} min read` : ""}
        </p>
      </header>
      <Toolbar sp={sp} range={range} filters={filters} clamped={d.clamped} />

      <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
        <StatTile label="Views" value={int(d.views)} current={d.views} previous={d.prev.views} />
        <StatTile label="Visitors" value={int(d.visitors)} current={d.visitors} previous={d.prev.visitors} />
        <StatTile label="Reads" value={int(d.reads)} current={d.reads} previous={d.prev.reads} hint="Reached the end after at least 40% of the reading time" />
        <StatTile label="Avg time on post" value={duration(d.avgEngaged)} current={d.avgEngaged} previous={d.prev.avgEngaged} />
      </div>

      <Card title="Views" className="mb-6">
        {d.views === 0 && !d.prev.views ? (
          <Empty>No views in this range.</Empty>
        ) : (
          <LineChart points={points} metric="Views" currentLabel={range.label} previousLabel="Previous period" />
        )}
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card title="How far readers get" aside="typical time to reach">
          {d.views === 0 ? (
            <Empty>Scroll depth appears with the first view.</Empty>
          ) : (
            <ol className="space-y-3">
              {steps.map((s) => (
                <li key={s.label}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-fg">
                      {s.label}
                      {s.at ? <span className="num ml-2 text-xs text-muted">{duration(s.at)}</span> : null}
                    </span>
                    <span className="num tabular-nums text-fg">
                      {int(s.value)} <span className="ml-1 text-xs text-muted">{pct(s.value, d.views)}</span>
                    </span>
                  </div>
                  <span aria-hidden className="mt-1 block h-2 overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-r-full bg-accent/70" style={{ width: `${Math.max(1, (s.value / d.views) * 100)}%` }} />
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card title="Time on post" aside="per view">
          <Histogram bins={d.hist.map((value, i) => ({ label: TIME_BUCKETS[i], value }))} unit="time on post" empty="Time appears with the first view." />
        </Card>
        <Card title="Sources" aside="visits that opened this post">
          <BarList
            valueLabel="Views"
            rows={
              d.referrers.length
                ? d.referrers.map((r) => ({ key: r.k, label: r.k, value: r.n }))
                : d.channels.map((r) => ({ key: r.k, label: CHANNEL_LABELS[r.k] ?? r.k, value: r.n }))
            }
            empty="Sources appear with the first view."
          />
          {d.referrers.length > 0 && d.channels.length > 0 && (
            <p className="mt-4 text-xs text-muted">
              By channel: {d.channels.map((c) => `${CHANNEL_LABELS[c.k] ?? c.k} ${int(c.n)}`).join(", ")}
            </p>
          )}
        </Card>
        <Card title="Contents clicks" aside={`${int(d.toc)} total`}>
          <BarList valueLabel="Clicks" rows={d.toc_by.map((r) => ({ key: r.k, label: `#${r.k}`, value: r.n }))} empty="Nobody used the table of contents in this range." />
        </Card>
        <Card title="Copied code" aside={`${int(d.copies)} total`}>
          <BarList
            valueLabel="Copies"
            rows={d.copies_by.map((r) => ({ key: r.k, label: r.k.replace(/^(\d+) \((.*)\)$/, "Block $1, $2"), value: r.n }))}
            empty="No code was copied in this range."
          />
        </Card>
        <Card title="Links followed" aside={`${int(d.outbound)} to other sites`}>
          <BarList valueLabel="Clicks" rows={d.outbound_by.map((r) => ({ key: r.k, label: r.k, value: r.n }))} empty="No links to other sites were followed in this range." />
          {d.related_by.length > 0 && (
            <div className="mt-6">
              <h3 className="mb-3 text-xs text-muted">Related posts opened from here ({int(d.related)})</h3>
              <BarList valueLabel="Clicks" rows={d.related_by.map((r) => ({ key: r.k, label: `/blog/${r.k}`, value: r.n }))} empty="" />
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
