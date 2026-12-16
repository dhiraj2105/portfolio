import { logoutEverywhere } from "@/app/admin/actions";
import { getOverview } from "@/lib/server/admin/overview";

export const metadata = { title: "Overview" };

const when = (d: Date) =>
  d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export default async function AdminHome() {
  const o = await getOverview(); // checks the session itself
  return (
    <div className="max-w-3xl">
      <h1 className="type-h3">Analytics</h1>
      <p className="mt-2 text-muted">
        Reading the {o.database === "prod" ? "production" : "development"} database. Charts and reports arrive in
        Phase 5; for now, this confirms sign-in and collection work.
      </p>

      <dl className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
        <div className="bg-surface p-5">
          <dt className="text-sm text-muted">Events stored</dt>
          <dd className="num mt-2 text-2xl">{o.events.toLocaleString("en-US")}</dd>
        </div>
        <div className="bg-surface p-5">
          <dt className="text-sm text-muted">Page views, last 24 hours</dt>
          <dd className="num mt-2 text-2xl">{o.pageviews24h.toLocaleString("en-US")}</dd>
        </div>
      </dl>

      <p className="mt-4 text-sm text-muted">
        {o.rollup.lastDay ? `Daily summaries up to ${o.rollup.lastDay}` : "No finished days to summarise yet"}
        {o.rollup.done > 0 && `; ${o.rollup.done} day${o.rollup.done === 1 ? "" : "s"} summarised just now`}
        {o.rollup.remaining > 0 && `; ${o.rollup.remaining} more on the next reload`}.
      </p>

      <section aria-labelledby="sessions-title" className="mt-14">
        <h2 id="sessions-title" className="font-medium">
          Signed-in browsers
        </h2>
        <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
          {o.sessions.map((s, i) => (
            <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
              <span>
                {s.device}
                {s.country && <span className="text-muted">, {s.country}</span>}
                {s.current && <span className="ml-2 text-accent">this browser</span>}
              </span>
              <span className="num text-xs text-muted">
                signed in {when(s.createdAt)}, last seen {when(s.lastSeenAt)}
              </span>
            </li>
          ))}
        </ul>
        <form action={logoutEverywhere} className="mt-5">
          <button
            type="submit"
            className="rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:border-accent/60"
          >
            Sign out everywhere
          </button>
        </form>
        <p className="mt-3 text-sm text-muted">
          To change the password, run the local set-admin script again; it signs out every browser.
        </p>
      </section>
    </div>
  );
}
