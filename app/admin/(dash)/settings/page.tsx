import { logoutEverywhere } from "@/app/admin/actions";
import { Card } from "@/components/admin/parts";
import { getSessions } from "@/lib/server/admin/sessions";

export const metadata = { title: "Settings" };

const when = (d: Date) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export default async function Settings() {
  const s = await getSessions(); // checks the session itself
  return (
    <div className="max-w-3xl">
      <header className="mb-6">
        <h1 className="type-h3">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Signed in as {s.email}, reading the {s.database === "prod" ? "production" : "development"} database.
        </p>
      </header>
      <Card title="Signed-in browsers">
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
        <form action={logoutEverywhere} className="mt-5">
          <button type="submit" className="rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:border-accent/60">
            Sign out everywhere
          </button>
        </form>
        <p className="mt-3 text-sm text-muted">
          To change the password, run the local set-admin script again; it signs out every browser. The rest of Settings
          (sign-in log, storage, export, “Don’t track this browser”) comes in Phase 6.
        </p>
      </Card>
    </div>
  );
}
