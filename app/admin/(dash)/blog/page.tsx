import Link from "next/link";

import { Card, CHANNEL_LABELS, duration, Empty, int, pct, Toolbar } from "@/components/admin/parts";
import { parseFilters, parseRange, withParams, type SearchParams } from "@/lib/admin/range";
import { getBlog } from "@/lib/server/admin/detail";

export const metadata = { title: "Blog" };

const COLS = [
  { key: "views", label: "Views" },
  { key: "visitors", label: "Visitors" },
  { key: "readRate", label: "Read" },
  { key: "avgEngaged", label: "Avg time" },
  { key: "avgDepth", label: "Avg depth" },
  { key: "outbound", label: "Outbound" },
  { key: "copies", label: "Copies" },
] as const;
type SortKey = (typeof COLS)[number]["key"];

export default async function Blog({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const range = parseRange(sp);
  const filters = parseFilters(sp);
  const { rows, clamped } = await getBlog(range, filters); // checks the session
  const sort = (COLS.find((c) => c.key === sp.sort)?.key ?? "views") as SortKey;
  const dir = sp.dir === "asc" ? 1 : -1;
  const table = rows
    .map((r) => ({ ...r, readRate: r.views ? r.reads / r.views : 0 }))
    .sort((a, b) => dir * (a[sort] - b[sort]) || (a.title < b.title ? -1 : 1));

  return (
    <>
      <header className="mb-6">
        <h1 className="type-h3">Blog</h1>
        <p className="mt-1 text-sm text-muted">
          {range.label}. A read means the reader reached the end of the post and spent at least 40% of its reading time on it.
        </p>
      </header>
      <Toolbar sp={sp} range={range} filters={filters} clamped={clamped} />

      <Card title="Posts" aside={`${table.length} post${table.length === 1 ? "" : "s"}`}>
        {table.length === 0 ? (
          <Empty>No posts yet. Posts in content/blog appear here as soon as they are published.</Empty>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-4 font-normal">Post</th>
                  {COLS.map((c) => {
                    const on = c.key === sort;
                    const next = on && dir === -1 ? "asc" : "desc";
                    return (
                      <th key={c.key} scope="col" aria-sort={on ? (dir === 1 ? "ascending" : "descending") : undefined} className="py-2 pr-4 text-right font-normal">
                        <Link href={withParams(sp, { sort: c.key, dir: next })} className={on ? "text-fg" : "hover:text-fg"}>
                          {c.label}
                          {on && <span aria-hidden>{dir === 1 ? " ↑" : " ↓"}</span>}
                        </Link>
                      </th>
                    );
                  })}
                  <th scope="col" className="py-2 font-normal">Top source</th>
                </tr>
              </thead>
              <tbody className="num tabular-nums">
                {table.map((r) => (
                  <tr key={r.slug} className="border-b border-line/60 align-top">
                    <td className="max-w-[11rem] py-2.5 pr-4 font-sans sm:max-w-[20rem]">
                      <Link href={`/admin/blog/${r.slug}${withParams(sp, { sort: undefined, dir: undefined })}`} className="block truncate text-fg hover:text-accent" title={r.title}>
                        {r.title}
                      </Link>
                      {!r.published && <span className="text-xs text-dim">removed or renamed</span>}
                    </td>
                    <td className="py-2.5 pr-4 text-right">
                      {int(r.views)}
                      <Change now={r.views} before={r.prevViews} />
                    </td>
                    <td className="py-2.5 pr-4 text-right">{int(r.visitors)}</td>
                    <td className="py-2.5 pr-4 text-right">{r.views ? pct(r.reads, r.views) : "–"}</td>
                    <td className="py-2.5 pr-4 text-right">{r.views ? duration(r.avgEngaged) : "–"}</td>
                    <td className="py-2.5 pr-4 text-right">{r.views ? `${Math.round(r.avgDepth)}%` : "–"}</td>
                    <td className="py-2.5 pr-4 text-right">{int(r.outbound)}</td>
                    <td className="py-2.5 pr-4 text-right">{int(r.copies)}</td>
                    <td className="max-w-[10rem] truncate py-2.5 font-sans text-muted">
                      {r.referrers[0]?.k ?? (r.channels[0] ? CHANNEL_LABELS[r.channels[0].k] ?? r.channels[0].k : "–")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 text-xs text-dim">
          Avg depth: how far the average view scrolled, counting each view at the deepest quarter it reached. Avg time: engaged
          time, only while the tab is visible and the reader is active.
        </p>
      </Card>
    </>
  );
}

function Change({ now, before }: { now: number; before: number }) {
  if (!before) return null;
  const r = Math.round(((now - before) / before) * 100);
  return (
    <span className={`ml-2 text-xs ${r > 0 ? "text-accent" : "text-muted"}`}>
      <span aria-hidden>{r > 0 ? "↑" : r < 0 ? "↓" : "→"}</span>
      {Math.abs(r)}%<span className="sr-only">{r >= 0 ? " more" : " fewer"} than the previous period</span>
    </span>
  );
}
