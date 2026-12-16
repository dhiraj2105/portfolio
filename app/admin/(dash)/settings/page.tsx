import { logoutEverywhere, logoutOthers } from "@/app/admin/actions";
import { Card, int } from "@/components/admin/parts";
import { getSettings } from "@/lib/server/admin/detail";

import PasswordForm from "./PasswordForm";
import TrackToggle from "./TrackToggle";

export const metadata = { title: "Settings" };

const when = (d: Date) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const LIMIT = 512 * 1024 * 1024; // Atlas M0
const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`;

const EVENT_LABEL: Record<string, string> = {
  login_ok: "Signed in",
  login_failed: "Wrong email or password",
  login_locked: "Sign-in refused while locked",
  lock_started: "Sign-in locked after repeated failures",
  logout: "Signed out",
  logout_all: "Signed out everywhere",
  logout_others: "Signed out other browsers",
  password_changed: "Password changed",
  password_change_failed: "Wrong current password when changing it",
};
const QUIET = new Set(["login_ok", "logout", "logout_others"]);

const EXPORTS = [
  { kind: "days", label: "Daily totals" },
  { kind: "pages", label: "Pages" },
  { kind: "posts", label: "Blog posts" },
  { kind: "events", label: "Events" },
  { kind: "searches", label: "Searches" },
];

export default async function Settings() {
  const s = await getSettings(); // checks the session itself
  const used = s.storage ? s.storage.used / LIMIT : 0;
  const others = s.sessions.filter((x) => !x.current).length;

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="type-h3">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Signed in as {s.email}, reading the {s.database === "prod" ? "production" : "development"} database.
        </p>
      </header>

      <Card title="This browser">
        <TrackToggle />
      </Card>

      <Card title="Signed-in browsers" aside={`${s.sessions.length}`}>
        <ul className="divide-y divide-line border-y border-line text-sm">
          {s.sessions.map((x, i) => (
            <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
              <span>
                {x.device}
                {x.country && <span className="text-muted">, {x.country}</span>}
                {x.current && <span className="ml-2 text-accent">this browser</span>}
              </span>
              <span className="num text-xs text-muted">
                signed in {when(x.createdAt)}, last seen {when(x.lastSeenAt)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-3">
          {others > 0 && (
            <form action={logoutOthers}>
              <button type="submit" className="rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:border-accent/60">
                Sign out other browsers
              </button>
            </form>
          )}
          <form action={logoutEverywhere}>
            <button type="submit" className="rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors hover:border-accent/60 hover:text-fg">
              Sign out everywhere
            </button>
          </form>
        </div>
      </Card>

      <Card title="Change password">
        <PasswordForm />
        <p className="mt-4 text-xs text-dim">Changing it keeps this browser signed in and signs out every other one.</p>
      </Card>

      <Card title="Sign-in log" aside="last 50">
        {s.log.length === 0 ? (
          <p className="text-sm text-muted">Nothing logged yet.</p>
        ) : (
          <ol className="divide-y divide-line/60 border-y border-line text-sm">
            {s.log.map((e, i) => (
              <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 py-2">
                <span className={QUIET.has(e.event) ? "text-muted" : "text-fg"}>
                  {EVENT_LABEL[e.event] ?? e.event}
                  {e.source === "script" && <span className="text-dim"> (set-admin script)</span>}
                  {e.device && <span className="text-dim">, {e.device}</span>}
                  {e.country && <span className="text-dim">, {e.country}</span>}
                </span>
                <span className="num text-xs text-muted">{when(e.ts)}</span>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <Card title="Storage" aside="Atlas free tier, 512 MB">
        {!s.storage ? (
          <p className="text-sm text-muted">Storage figures are not available for this database user.</p>
        ) : (
          <>
            <p className="flex items-baseline justify-between text-sm">
              <span className="text-fg">
                {mb(s.storage.used)} <span className="text-muted">used</span>
              </span>
              <span className="num text-muted">{(used * 100).toFixed(1)}%</span>
            </p>
            <span
              role="meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(used * 100)}
              aria-label="Database storage used"
              className="mt-2 block h-2 overflow-hidden rounded-full bg-line"
            >
              <span className={`block h-full rounded-r-full ${used >= 0.9 ? "bg-fg" : "bg-accent/70"}`} style={{ width: `${Math.max(1, used * 100)}%` }} />
            </span>
            <p className="mt-3 text-xs text-muted">
              {mb(s.storage.indexes)} of that is indexes. {int(s.storage.rawEvents)} raw events, each kept 400 days.
            </p>
            {used >= 0.7 && (
              <p className="mt-3 text-sm text-fg">
                {used >= 0.9 ? "Storage is almost full: new events will start failing at 512 MB." : "Storage is over 70%."} Export what
                you need below, then shorten the raw-event retention or move to a larger cluster.
              </p>
            )}
          </>
        )}
      </Card>

      <Card title="Export">
        <form action="/admin/export" method="get" className="flex flex-wrap items-end gap-3 text-sm">
          <label className="text-muted">
            Data
            <select name="kind" className="mt-1 block rounded-lg border border-line bg-canvas px-3 py-2 text-fg">
              {EXPORTS.map((e) => (
                <option key={e.kind} value={e.kind}>
                  {e.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-muted">
            Range
            <select name="range" defaultValue="30d" className="mt-1 block rounded-lg border border-line bg-canvas px-3 py-2 text-fg">
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="12m">Last 12 months</option>
            </select>
          </label>
          <label className="text-muted">
            Format
            <select name="format" className="mt-1 block rounded-lg border border-line bg-canvas px-3 py-2 text-fg">
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </select>
          </label>
          <button type="submit" className="rounded-full border border-line px-4 py-2 text-fg transition-colors hover:border-accent/60">
            Download
          </button>
        </form>
        <p className="mt-3 text-xs text-dim">Summaries only, no raw events. Filters from the other screens are not applied here.</p>
      </Card>
    </div>
  );
}
