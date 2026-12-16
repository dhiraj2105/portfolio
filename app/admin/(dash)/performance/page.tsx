import { Card, Empty, int, pct, Toolbar } from "@/components/admin/parts";
import { parseFilters, parseRange, type SearchParams } from "@/lib/admin/range";
import { getPerformance, VITAL_LIMITS } from "@/lib/server/admin/detail";

export const metadata = { title: "Performance" };

const METRICS = ["LCP", "INP", "CLS", "FCP", "TTFB"] as const;
const ABOUT: Record<string, string> = {
  LCP: "Largest Contentful Paint: when the main content shows",
  INP: "Interaction to Next Paint: how fast the page answers a tap or click",
  CLS: "Cumulative Layout Shift: how much the layout jumps",
  FCP: "First Contentful Paint: when anything first shows",
  TTFB: "Time to First Byte: how fast the server answers",
};

const fmt = (metric: string, v: number) => (VITAL_LIMITS[metric]?.unit === "ms" ? (v >= 1000 ? `${(v / 1000).toFixed(2)} s` : `${Math.round(v)} ms`) : v.toFixed(3));
const rating = (metric: string, v: number) => {
  const l = VITAL_LIMITS[metric];
  if (!l) return null;
  return v <= l.good ? "good" : v <= l.poor ? "needs work" : "poor";
};

export default async function Performance({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const range = parseRange(sp);
  const filters = parseFilters(sp);
  const { rows, notFound, clamped } = await getPerformance(range, filters); // checks the session
  const routes = [...new Set(rows.map((r) => r.route))].sort((a, b) => {
    const n = (x: string) => rows.filter((r) => r.route === x).reduce((s, r) => s + r.n, 0);
    return n(b) - n(a);
  });
  const approx = rows.some((r) => r.approx);

  return (
    <>
      <header className="mb-6">
        <h1 className="type-h3">Performance</h1>
        <p className="mt-1 text-sm text-muted">
          {range.label}. Core Web Vitals from real visitors (pages loaded in full; pages opened by in-site navigation have none), at the 75th percentile, the value Google
          uses. Each bar shows the share of loads rated good, needs work and poor.
        </p>
      </header>
      <Toolbar sp={sp} range={range} filters={filters} clamped={clamped} />

      <Card title="Web Vitals by page" className="mb-6" aside="p75">
        {routes.length === 0 ? (
          <Empty>No Web Vitals in this range. They arrive when a visitor leaves or hides the first page they opened.</Empty>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-4 font-normal">Page</th>
                  {METRICS.map((m) => (
                    <th key={m} scope="col" className="py-2 pr-4 font-normal" title={ABOUT[m]}>
                      {m}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {routes.map((route) => (
                  <tr key={route} className="border-b border-line/60 align-top">
                    <td className="route max-w-[10rem] truncate py-3 pr-4 text-fg">{route}</td>
                    {METRICS.map((m) => {
                      const r = rows.find((x) => x.route === route && x.metric === m);
                      if (!r || !r.n) return <td key={m} className="py-3 pr-4 text-dim">–</td>;
                      const rate = rating(m, r.p75);
                      const total = r.good + r.ni + r.poor || 1;
                      return (
                        <td key={m} className="py-3 pr-4">
                          <span className="num tabular-nums text-fg">{fmt(m, r.p75)}</span>
                          <span className={`ml-2 text-xs ${rate === "good" ? "text-accent" : rate === "poor" ? "text-fg" : "text-muted"}`}>{rate}</span>
                          <span
                            className="mt-1.5 flex h-1.5 w-24 gap-[2px] overflow-hidden rounded-full"
                            role="img"
                            aria-label={`${pct(r.good, total)} good, ${pct(r.ni, total)} needs work, ${pct(r.poor, total)} poor`}
                            title={`${pct(r.good, total)} good, ${pct(r.ni, total)} needs work, ${pct(r.poor, total)} poor`}
                          >
                            {r.good > 0 && <span className="bg-accent/80" style={{ width: `${(r.good / total) * 100}%` }} />}
                            {r.ni > 0 && <span className="bg-[#b4b4b4]/60" style={{ width: `${(r.ni / total) * 100}%` }} />}
                            {r.poor > 0 && <span className="bg-fg" style={{ width: `${(r.poor / total) * 100}%` }} />}
                          </span>
                          <span className="num mt-1 block text-[11px] text-dim">{int(r.n)} loads</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <dl className="mt-4 grid gap-x-6 gap-y-1 text-xs text-dim sm:grid-cols-2">
          {METRICS.map((m) => (
            <div key={m}>
              <dt className="inline text-muted">{m}</dt>{" "}
              <dd className="inline">
                {ABOUT[m].split(": ")[1]}; good up to {fmt(m, VITAL_LIMITS[m].good)}, poor above {fmt(m, VITAL_LIMITS[m].poor)}.
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1.5"><span aria-hidden className="h-1.5 w-3 rounded-full bg-accent/80" />good</span>
          <span className="flex items-center gap-1.5"><span aria-hidden className="h-1.5 w-3 rounded-full bg-[#b4b4b4]/60" />needs work</span>
          <span className="flex items-center gap-1.5"><span aria-hidden className="h-1.5 w-3 rounded-full bg-fg" />poor</span>
        </p>
        {approx && <p className="mt-2 text-xs text-dim">Some days were summarised before individual values were kept, so their p75 is approximate.</p>}
      </Card>

      <Card title="Missing pages (404)" aside="where the broken link was">
        {notFound.length === 0 ? (
          <Empty>No missing pages were hit in this range.</Empty>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-4 font-normal">Missing path</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Came from</th>
                  <th scope="col" className="py-2 text-right font-normal">Hits</th>
                </tr>
              </thead>
              <tbody>
                {notFound.map((r) => (
                  <tr key={`${r.path}|${r.ref}`} className="border-b border-line/60">
                    <td className="route max-w-[14rem] truncate py-2 pr-4 text-fg">{r.path}</td>
                    <td className="max-w-[14rem] truncate py-2 pr-4 text-muted">{r.ref ?? "typed or unknown"}</td>
                    <td className="num py-2 text-right tabular-nums">{int(r.n)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
