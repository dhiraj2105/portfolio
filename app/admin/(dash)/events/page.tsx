import { BarList, Card, Empty, Histogram, int, pct, TIME_BUCKETS, Toolbar } from "@/components/admin/parts";
import { parseFilters, parseRange, type SearchParams } from "@/lib/admin/range";
import { getEvents } from "@/lib/server/admin/detail";

export const metadata = { title: "Events" };

/** What each stored event means, in the words the dashboard uses. */
const MEANING: Record<string, string> = {
  click: "Clicked a tracked link",
  outbound: "Followed a link to another site",
  section_view: "Saw a home-page section for 1 s",
  map_inspect: "Inspected a hero map component",
  read_depth: "Scrolled a post to 25/50/75/100%",
  read_complete: "Read a post to the end",
  code_copy: "Copied a code block",
  search: "Searched the blog",
  tag_filter: "Filtered the blog by tag",
  page_change: "Changed blog page",
  palette_open: "Opened the command palette",
  palette_select: "Ran a palette command",
  not_found: "Hit a missing page",
  vitals: "Sent Web Vitals",
  resume_download: "Opened the résumé",
  contact: "Clicked a contact link",
  project_open: "Opened a project link",
  rss_click: "Opened the RSS feed",
  related_click: "Opened a related post",
  toc_click: "Used a post's contents",
  search_select: "Opened a search result",
  nav: "Used the navigation",
  map_link: "Followed a hero map link",
};

const PROP_LABEL: Record<string, string> = { _path: "On page" };

export default async function Events({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const range = parseRange(sp);
  const filters = parseFilters(sp);
  const { rows, visitors, clamped } = await getEvents(range, filters); // checks the session
  const max = Math.max(1, ...rows.map((r) => r.count));

  return (
    <>
      <header className="mb-6">
        <h1 className="type-h3">Events</h1>
        <p className="mt-1 text-sm text-muted">
          {range.label}. Everything the tracker records except page views, time on page and Web Vitals, which have their own screens. Open an event to see its details, the pages it happened on, and how long
          after opening the page it happened.
        </p>
      </header>
      <Toolbar sp={sp} range={range} filters={filters} clamped={clamped} />

      <Card title="All events" aside={`% of ${int(visitors)} visitors`}>
        {rows.length === 0 ? (
          <Empty>No events in this range.</Empty>
        ) : (
          <ul className="border-t border-line">
            {rows.map((r) => {
              const change = r.prev ? Math.round(((r.count - r.prev) / r.prev) * 100) : null;
              return (
                <li key={r.n} className="border-b border-line">
                  <details className="group">
                    <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 py-3 outline-none focus-visible:ring-1 focus-visible:ring-accent/60 sm:grid-cols-[minmax(0,1fr)_6rem_6rem_5rem]">
                      <span className="min-w-0">
                        <span className="num text-sm text-fg">
                          <span aria-hidden className="mr-1.5 inline-block text-dim transition-transform group-open:rotate-90">›</span>
                          {r.n}
                        </span>
                        <span className="ml-2 text-xs text-muted">{MEANING[r.n] ?? ""}</span>
                        <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-line">
                          <span className="block h-full rounded-full bg-accent/70" style={{ width: `${Math.max(1.5, (r.count / max) * 100)}%` }} />
                        </span>
                      </span>
                      <span className="num text-right text-sm tabular-nums text-fg">
                        {int(r.count)}
                        {change !== null && (
                          <span className={`ml-1.5 text-xs ${change > 0 ? "text-accent" : "text-muted"}`}>
                            <span aria-hidden>{change > 0 ? "↑" : change < 0 ? "↓" : "→"}</span>
                            {Math.abs(change)}%
                          </span>
                        )}
                      </span>
                      <span className="num hidden text-right text-sm tabular-nums text-muted sm:block">{int(r.visitors)} visitors</span>
                      <span className="num hidden text-right text-sm tabular-nums text-muted sm:block">{pct(r.visitors, visitors)}</span>
                    </summary>
                    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-6 pt-2 lg:grid-cols-2">
                      <p className="num text-xs text-muted sm:hidden">
                        {int(r.visitors)} visitors, {pct(r.visitors, visitors)} of all
                      </p>
                      {r.props.map((p) => (
                        <div key={p.key}>
                          <h3 className="mb-3 text-xs text-muted">{PROP_LABEL[p.key] ?? p.key}</h3>
                          <BarList valueLabel="Count" limit={6} rows={p.values.map((v) => ({ key: v.k, label: v.k, value: v.n }))} empty="–" />
                        </div>
                      ))}
                      <div>
                        <h3 className="mb-3 text-xs text-muted">Time after opening the page</h3>
                        <Histogram bins={r.at.map((value, i) => ({ label: TIME_BUCKETS[i], value }))} unit="time to event" empty="No timing for this event." />
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 text-xs text-dim">
          Visitors are counted per day and added up, so a visitor who comes back on three days counts three times.
        </p>
      </Card>
    </>
  );
}
