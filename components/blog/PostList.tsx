import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { formatDate, type PostMeta } from "@/lib/blog";
import type { ExternalArticle } from "@/lib/data";

export function PostList({ posts, emptyText }: { posts: PostMeta[]; emptyText?: string }) {
  if (posts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line px-6 py-10">
        <p className="text-fg">No posts yet.</p>
        <p className="mt-1 text-muted">
          {emptyText ?? "The first one is being written. Subscribe via RSS to get it when it ships."}
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line border-y border-line">
      {posts.map((p) => (
        <li key={p.slug}>
          <Link href={`/blog/${p.slug}`} className="group flex items-start justify-between gap-6 py-8">
            <span className="min-w-0">
              <span className="num flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                <time dateTime={p.date}>{formatDate(p.date)}</time>
                <span className="text-dim">/</span>
                <span>{p.readingMinutes} min read</span>
                {p.draft && <span className="rounded-full border border-accent/50 px-2 text-xs text-accent">draft</span>}
              </span>
              <span className="mt-2 block text-2xl font-semibold tracking-[-0.03em] text-fg transition-colors group-hover:text-accent md:text-[1.75rem]">
                {p.title}
              </span>
              <span className="mt-2 block max-w-[60ch] text-muted">{p.description}</span>
              {p.tags.length > 0 && (
                <span className="mt-4 flex flex-wrap gap-2">
                  {p.tags.map((t) => (
                    <span key={t} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">{t}</span>
                  ))}
                </span>
              )}
            </span>
            <ArrowRight
              aria-hidden
              className="mt-1 shrink-0 text-muted transition-transform duration-500 ease-bounce group-hover:translate-x-1 group-hover:text-accent"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ExternalList({ items }: { items: ExternalArticle[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((a) => (
        <li key={a.url}>
          <a
            href={a.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between gap-6 py-5"
          >
            <span className="min-w-0">
              <span className="block text-sm text-muted">{a.outlet}</span>
              <span className="mt-1 block text-lg font-medium tracking-[-0.02em] text-fg transition-colors group-hover:text-accent">
                {a.title}
              </span>
            </span>
            <ArrowUpRight
              aria-hidden
              size={18}
              className="shrink-0 text-muted transition-transform duration-500 ease-bounce group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-accent"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
