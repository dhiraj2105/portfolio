import AutoRefresh from "@/components/admin/AutoRefresh";
import { BarList, Card, countryName, Empty } from "@/components/admin/parts";
import { getLive } from "@/lib/server/admin/report";

export const metadata = { title: "Live" };

const time = (d: Date) =>
  d.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export default async function Live() {
  const live = await getLive(); // checks the session itself
  return (
    <>
      <AutoRefresh seconds={10} />
      <header className="mb-6">
        <h1 className="type-h3">Live</h1>
        <p className="mt-1 text-sm text-muted">The last 30 minutes, refreshed every 10 seconds while this tab is open. Times are IST.</p>
      </header>

      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-line bg-line">
        <div className="bg-surface p-4 sm:p-5">
          <p className="text-xs text-muted">On the site now</p>
          <p className="mt-2 flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${live.active ? "bg-accent" : "bg-dim"}`} />
            {live.active}
          </p>
          <p className="mt-1 text-xs text-dim">active in the last 5 min</p>
        </div>
        <div className="bg-surface p-4 sm:p-5">
          <p className="text-xs text-muted">Visitors</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight">{live.visitors30}</p>
          <p className="mt-1 text-xs text-dim">last 30 min</p>
        </div>
        <div className="bg-surface p-4 sm:p-5">
          <p className="text-xs text-muted">Page views</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight">{live.pageviews30}</p>
          <p className="mt-1 text-xs text-dim">last 30 min</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card title="Where they are" aside="Latest page per visitor">
          <BarList
            valueLabel="Visitors"
            rows={live.pagesNow.map((r) => ({ key: r.k, label: r.k, value: r.n }))}
            empty="Nobody in the last 30 minutes."
          />
        </Card>
        <Card title="Events" aside="Newest first">
          {live.stream.length === 0 ? (
            <Empty>Events appear here a few seconds after they happen.</Empty>
          ) : (
            <ol className="max-h-[34rem] space-y-0 overflow-y-auto text-sm">
              {live.stream.map((e, i) => (
                <li key={i} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 border-b border-line/60 py-2 last:border-0">
                  <span className="num text-xs text-dim">{time(e.ts)}</span>
                  <span className="min-w-0">
                    <span className="num text-xs text-accent">{e.n}</span> <span className="text-fg">{e.path}</span>
                    <span className="block truncate text-xs text-muted">
                      {[e.country && countryName(e.country), e.device, e.detail].filter(Boolean).join(", ")}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}
