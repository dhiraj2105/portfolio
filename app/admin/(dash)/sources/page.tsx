import Link from "next/link";

import { BarList, Card, CHANNEL_LABELS, Empty, int, pct, Toolbar } from "@/components/admin/parts";
import type { SearchParams } from "@/lib/admin/range";

import { loadScreen } from "../_lib/load";

export const metadata = { title: "Sources" };

export default async function Sources({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { sp, range, filters, current: c, filterHref } = await loadScreen(searchParams);
  const visits = c.totals.visits;
  const landings = c.pages.filter((p) => p.entries > 0).sort((a, b) => b.entries - a.entries);

  return (
    <>
      <header className="mb-6">
        <h1 className="type-h3">Sources</h1>
        <p className="mt-1 text-sm text-muted">
          {range.label}. Where visits come from, judged by the first page of each visit. Select a source to see only its visits.
        </p>
      </header>
      <Toolbar sp={sp} range={range} filters={filters} clamped={c.clamped} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card title="Channels">
          <BarList
            valueLabel="Visits"
            total={visits}
            limit={10}
            rows={c.lists.channels.map((r) => ({ key: r.k, label: CHANNEL_LABELS[r.k] ?? r.k, value: r.n, href: filterHref("channel", r.k) }))}
            empty="Channels appear with the first visit."
          />
          <p className="mt-4 text-xs text-dim">
            Search: Google, Bing, DuckDuckGo… AI assistants: ChatGPT, Perplexity, Claude, Gemini… Social: LinkedIn, X, Reddit,
            Hacker News… Code: GitHub, npm. Campaigns: any link with utm_ tags. Direct: no referrer.
          </p>
        </Card>
        <Card title="Referring sites">
          <BarList
            valueLabel="Visits"
            total={visits}
            limit={10}
            rows={c.lists.referrers.map((r) => ({ key: r.k, label: r.k, value: r.n, href: filterHref("referrer", r.k) }))}
            empty="No visits from other sites in this range. Backlinks and shares that send readers show up here."
          />
        </Card>
        <Card title="Campaigns" aside="source / medium / campaign">
          <BarList
            valueLabel="Visits"
            limit={10}
            rows={c.lists.campaigns.map((r) => ({ key: r.k, label: r.k, value: r.n }))}
            empty={
              <>
                No tagged links in this range. Add <code className="num text-fg">?utm_source=…&amp;utm_campaign=…</code> to a link you
                share to see it here.
              </>
            }
          />
        </Card>
        <Card title="Landing pages" aside="Where visits start">
          {landings.length === 0 ? (
            <Empty>Landing pages appear once someone visits.</Empty>
          ) : (
            <div className="-mx-5 overflow-x-auto px-5">
              <table className="w-full min-w-[460px] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr className="border-b border-line">
                    <th scope="col" className="py-2 pr-4 font-normal">Page</th>
                    <th scope="col" className="py-2 pr-4 text-right font-normal">Visits</th>
                    <th scope="col" className="py-2 font-normal">Arrived from</th>
                  </tr>
                </thead>
                <tbody>
                  {landings.slice(0, 15).map((p) => (
                    <tr key={p.path} className="border-b border-line/60 align-top">
                      <td className="max-w-[14rem] py-2 pr-4">
                        <Link href={filterHref("page", p.path)} className="block truncate text-fg hover:text-accent">
                          {p.path}
                        </Link>
                      </td>
                      <td className="num py-2 pr-4 text-right tabular-nums">{int(p.entries)}</td>
                      <td className="py-2 text-xs text-muted">
                        {p.channels
                          .slice(0, 3)
                          .map((ch) => `${CHANNEL_LABELS[ch.k] ?? ch.k} ${pct(ch.n, p.entries)}`)
                          .join(", ")}
                        {p.referrers.length > 0 && (
                          <span className="block text-dim">{p.referrers.slice(0, 3).map((r) => r.k).join(", ")}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
