import Link from "next/link";
import { Suspense } from "react";

import { logout } from "@/app/admin/actions";
import AdminNav from "@/components/admin/AdminNav";
import NavProgress from "@/components/admin/NavProgress";
import { verifySession } from "@/lib/server/auth/dal";

// Signed-in admin pages. This check is for the UI only: layouts don't re-run
// on every navigation, so each page and data function checks again.
export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const { email } = await verifySession();
  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10 lg:px-8">
      <Suspense>
        <NavProgress />
      </Suspense>
      <aside className="border-b border-line py-4 lg:sticky lg:top-0 lg:h-svh lg:border-b-0 lg:py-8">
        <div className="flex items-center justify-between gap-4 lg:h-full lg:flex-col lg:items-stretch lg:gap-8">
          <Link href="/admin" className="route text-sm text-accent">
            ~/admin
          </Link>
          <form action={logout} className="lg:order-last lg:mt-auto">
            <button type="submit" className="text-sm text-muted hover:text-fg" title={email}>
              Sign out
            </button>
          </form>
          <div className="hidden lg:block">
            <Suspense>
              <AdminNav />
            </Suspense>
          </div>
        </div>
        <div className="mt-3 lg:hidden">
          <Suspense>
            <AdminNav />
          </Suspense>
        </div>
      </aside>
      <main className="min-w-0 py-8 lg:py-10">{children}</main>
    </div>
  );
}
