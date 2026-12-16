import Link from "next/link";

import { Card, duration, Empty, Funnel, int, pct, Toolbar } from "@/components/admin/parts";
import { withParams, type SearchParams } from "@/lib/admin/range";
import type { PageRow } from "@/lib/server/admin/report";

import { loadScreen } from "../_lib/load";

export const metadata = { title: "Pages" };

// The home page's sections, top to bottom (app/(site)/page.tsx).
const SECTIONS = [
  ["experience", "Experience"],
  ["work", "Work"],
  ["stack", "Stack"],
  ["writing", "Writing"],
  ["contact", "Contact"],
] as const;

const COLS = [
  { id: "path", label: "Page", get: (r: PageRow) => r.path },
  { id: "pageviews", label: "Views", get: (r: PageRow) => r.pageviews },
  { id: "visitors", label: "Visitors", get: (r: PageRow) => r.visitors },
  { id: "engaged", label: "Avg engaged", get: (r: PageRow) => (r.engaged_n ? r.engaged_s / r.engaged_n : 0) },
  { id: "entries", label: "Entries", get: (r: PageRow) => r.entries },
  { id: "exits", label: "Exits", get: (r: PageRow) => r.exits },
  { id: "bounce", label: "Bounce", get: (r: PageRow) => (r.entries ? r.bounces / r.entries : -1) },
] as const;
type ColId = (typeof COLS)[number]["id"];

export default async function Pages({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { sp, range, filters, current: c, filterHref } = await loadScreen(searchParams);
  const sortId = (COLS.find((x) => x.id === sp.sort)?.id ?? "pageviews") as ColId;
  const dir = sp.dir === "asc" ? 1 : -1;
  const col = COLS.find((x) => x.id === sortId)!;
  const rows = [...c.pages].sort((a, b) => {
    const x = col.get(a);
    const y = col.get(b);
    return (x < y ? -1 : x > y ? 1 : 0) * dir || (a.path < b.path ? -1 : 1);
  });
  const home = c.pages.find((r) => r.path === "/")?.pageviews ?? 0;
  const reach = new Map(c.sections.map((s) => [s.k, s.n]));

  return (
    <>
      <header className="mb-6">
        <h1 className="type-h3">Pages</h1>
        <p className="mt-1 text-sm text-muted">{range.label}. Select a page to filter every screen by visits that viewed it.</p>
      </header>
      <Toolbar sp={sp} range={range} filters={filters} clamped={c.clamped} />

      <Card title="All pages" aside={`${rows.length} ${rows.length === 1 ? "page" : "pages"}`}>
        {rows.length === 0 ? (
          <Empty>Pages appear here once someone visits the site.</Empty>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-b border-line">
                  {COLS.map((x) => {
                    const on = x.id === sortId;
                    const next = on && dir === -1 ? "asc" : "desc";
                    return (
                      <th key={x.id} scope="col" aria-sort={on ? (dir === 1 ? "ascending" : "descending") : undefined} className={`py-2 pr-4 font-normal ${x.id === "path" ? "" : "text-right"}`}>
                        <Link href={withParams(sp, { sort: x.id, dir: next })} className={`hover:text-fg ${on ? "text-fg" : ""}`}>
                          {x.label}
                          {on && <span aria-hidden> {dir === 1 ? "↑" : "↓"}</span>}
                        </Link>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="num tabular-nums">
                {rows.map((r) => (
                  <tr key={r.path} className="border-b border-line/60 hover:bg-raised/60">
                    <td className="max-w-[9rem] py-2 pr-4 font-sans sm:max-w-[22rem]">
                      <Link href={filterHref("page", r.path)} className="block truncate text-fg hover:text-accent" title={`Filter by ${r.path}`}>
                        {r.path}
                      </Link>
                      {r.route === "(other)" && <span className="text-xs text-dim">not a site page (404 or junk)</span>}
                    </td>
                    <td className="py-2 pr-4 text-right">{int(r.pageviews)}</td>
                    <td className="py-2 pr-4 text-right">{int(r.visitors)}</td>
                    <td className="py-2 pr-4 text-right">{r.engaged_n ? duration(r.engaged_s / r.engaged_n) : "–"}</td>
                    <td className="py-2 pr-4 text-right">{int(r.entries)}</td>
                    <td className="py-2 pr-4 text-right">{int(r.exits)}</td>
                    <td className="py-2 pr-4 text-right">{r.entries ? pct(r.bounces, r.entries) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 text-xs text-dim">
          Visitors are summed per day. Bounce is the share of visits that started on the page and left after one page view
          and under 10 s.
        </p>
      </Card>

      <Card title="How far down the home page people get" className="mt-6" aside="Home page views that reached each section">
        <Funnel
          steps={[{ label: "Home page (hero)", value: home }, ...SECTIONS.map(([id, label]) => ({ label, value: reach.get(id) ?? 0 }))]}
          empty="No home page views in this range."
        />
        <p className="mt-4 text-xs text-dim">A section counts once it has held the middle of the screen for a second.</p>
      </Card>
    </>
  );
}
