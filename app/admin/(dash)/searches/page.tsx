import { BarList, Card, Empty, int, pct, Toolbar } from "@/components/admin/parts";
import { parseFilters, parseRange, type SearchParams } from "@/lib/admin/range";
import { getSearches } from "@/lib/server/admin/detail";

export const metadata = { title: "Searches" };

export default async function Searches({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const range = parseRange(sp);
  const filters = parseFilters(sp);
  const s = await getSearches(range, filters); // checks the session
  const zeroTotal = s.zero.reduce((a, r) => a + r.zero_results, 0);

  return (
    <>
      <header className="mb-6">
        <h1 className="type-h3">Searches</h1>
        <p className="mt-1 text-sm text-muted">
          {range.label}. What people look for in the blog and the command palette. Queries that look like an email or phone number
          are stored as [redacted].
        </p>
      </header>
      <Toolbar sp={sp} range={range} filters={filters} clamped={s.clamped} />

      <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
        <Tile label="Blog searches" value={int(s.searches)} />
        <Tile label="Search to post" value={s.searches ? pct(s.selects, s.searches) : "–"} hint="Searches followed by opening a result" />
        <Tile label="No results" value={s.searches ? pct(zeroTotal, s.searches) : "–"} />
        <Tile label="Palette opens" value={int(s.palette.opens)} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card title="Blog queries">
          {s.blog.length === 0 ? (
            <Empty>No blog searches in this range.</Empty>
          ) : (
            <div className="-mx-5 overflow-x-auto px-5">
              <table className="w-full min-w-[380px] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr className="border-b border-line">
                    <th scope="col" className="py-2 pr-4 font-normal">Query</th>
                    <th scope="col" className="py-2 pr-4 text-right font-normal">Searches</th>
                    <th scope="col" className="py-2 pr-4 text-right font-normal">Opened a post</th>
                    <th scope="col" className="py-2 text-right font-normal">No results</th>
                  </tr>
                </thead>
                <tbody className="num tabular-nums">
                  {s.blog.slice(0, 40).map((r) => (
                    <tr key={r.q} className="border-b border-line/60">
                      <td className="max-w-[12rem] truncate py-2 pr-4 text-fg">{r.q}</td>
                      <td className="py-2 pr-4 text-right">{int(r.count)}</td>
                      <td className="py-2 pr-4 text-right">{pct(r.selects, r.count)}</td>
                      <td className={`py-2 text-right ${r.zero_results ? "text-fg" : "text-dim"}`}>{int(r.zero_results)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title="Searches with no results" aside="topics to write about">
          <BarList valueLabel="Searches" rows={s.zero.map((r) => ({ key: r.q, label: r.q, value: r.zero_results }))} empty="Every search found something." />
        </Card>
        <Card title="Palette commands" aside={`${int(s.palette.selects)} run`}>
          <BarList valueLabel="Runs" rows={s.palette.commands.map((r) => ({ key: r.k, label: r.k, value: r.n }))} empty="No palette commands in this range." />
          {s.palette.via.length > 0 && (
            <p className="mt-4 text-xs text-muted">
              Opened with {s.palette.via.map((v) => `${v.k === "keys" ? "the keyboard" : "the button"} ${int(v.n)}`).join(", ")}.
            </p>
          )}
        </Card>
        <Card title="Palette queries" aside="typed before running a command">
          <BarList valueLabel="Runs" rows={s.palette.typed.map((r) => ({ key: r.q, label: r.q, value: r.count }))} empty="Nobody typed in the palette in this range." />
        </Card>
        <Card title="Tag filters">
          <BarList valueLabel="Uses" rows={s.tags.map((r) => ({ key: r.k, label: r.k, value: r.n }))} empty="No tag filters in this range." />
        </Card>
        <Card title="Blog pages visited" aside="pagination">
          <BarList valueLabel="Changes" rows={s.pageChanges.map((r) => ({ key: r.k, label: `Page ${r.k}`, value: r.n }))} empty="Nobody moved past the first page." />
        </Card>
      </div>
    </>
  );
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0 bg-surface p-4 sm:p-5">
      <p className="text-xs text-muted" title={hint}>
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-fg">{value}</p>
    </div>
  );
}
