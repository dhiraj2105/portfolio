import Link from "next/link";

import { logout } from "@/app/admin/actions";
import { verifySession } from "@/lib/server/auth/dal";

// Signed-in admin pages. This check is for the UI only: layouts don't re-run
// on every navigation, so each page and data function checks again.
export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const { email } = await verifySession();
  return (
    <>
      <header className="border-b border-line">
        <div className="container-page flex h-14 items-center justify-between gap-4 text-sm">
          <Link href="/admin" className="route text-accent">
            ~/admin
          </Link>
          <div className="flex items-center gap-4 text-muted">
            <span className="hidden sm:inline">{email}</span>
            <form action={logout}>
              <button type="submit" className="link-underline hover:text-fg">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="container-page py-12">{children}</main>
    </>
  );
}
