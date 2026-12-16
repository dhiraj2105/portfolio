import type { Metadata } from "next";

// /admin: private dashboard. No public chrome, no tracker, never indexed.
// Access control lives in lib/server/auth/dal.ts (checked by every page,
// action and data function), with an optimistic cookie check in proxy.ts.

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: null },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-svh bg-canvas text-fg">{children}</div>;
}
