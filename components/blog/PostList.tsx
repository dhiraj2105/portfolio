import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { postHref, type Post } from "@/lib/posts";

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function PostList({ posts }: { posts: Post[] }) {
  if (posts.length === 0) {
    return <p className="border-y border-line py-10 text-muted">No posts yet. The first one is in progress.</p>;
  }

  return (
    <ul className="divide-y divide-line border-y border-line">
      {posts.map((p) => {
        const inner = (
          <>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                {p.date && <time className="num" dateTime={p.date}>{fmt(p.date)}</time>}
                {p.external && <span>on {p.external.outlet}</span>}
                {p.tags.map((t) => (
                  <span key={t} className="rounded-full border border-line px-2 py-0.5 text-xs">{t}</span>
                ))}
              </span>
              <span className="mt-2 block text-2xl font-semibold tracking-[-0.03em] text-fg transition-colors group-hover:text-accent md:text-[1.75rem]">
                {p.title}
              </span>
              <span className="mt-2 block max-w-[60ch] text-muted">{p.description}</span>
            </span>
            <ArrowUpRight
              aria-hidden
              className="mt-1 shrink-0 text-muted transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-accent"
            />
          </>
        );
        const cls = "group flex items-start justify-between gap-6 py-8";
        return (
          <li key={p.slug}>
            {p.external ? (
              <a href={postHref(p)} target="_blank" rel="noopener noreferrer" className={cls}>
                {inner}
              </a>
            ) : (
              <Link href={postHref(p)} className={cls}>
                {inner}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
