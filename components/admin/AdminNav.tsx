"use client";

// Dashboard navigation. Keeps the range and filters in the query string when
// moving between screens. A sidebar on wide screens, a scrolling row on phones.
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/pages", label: "Pages" },
  { href: "/admin/blog", label: "Blog" },
  { href: "/admin/sources", label: "Sources" },
  { href: "/admin/audience", label: "Audience" },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/searches", label: "Searches" },
  { href: "/admin/performance", label: "Performance" },
  { href: "/admin/live", label: "Live" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminNav() {
  const path = usePathname();
  const qs = useSearchParams().toString();
  return (
    <nav aria-label="Dashboard" className="-mx-1 overflow-x-auto lg:mx-0 lg:overflow-visible">
      <ul className="flex gap-1 px-1 lg:flex-col lg:px-0">
        {ITEMS.map((it) => {
          const on = path === it.href || (it.href !== "/admin" && path.startsWith(`${it.href}/`));
          const keep = it.href !== "/admin/live" && it.href !== "/admin/settings" && qs;
          return (
            <li key={it.href} className="shrink-0">
              <Link
                href={keep ? `${it.href}?${qs}` : it.href}
                aria-current={on ? "page" : undefined}
                className={`block rounded-lg px-3 py-2 text-sm transition-colors ${on ? "bg-raised text-fg" : "text-muted hover:text-fg"}`}
              >
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
