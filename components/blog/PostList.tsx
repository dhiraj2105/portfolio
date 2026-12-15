// Shared blog list pieces. No hooks and no Node APIs, so they render on the
// server (home Writing section) and inside the client BlogBrowser alike.
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { formatDate, type PostMeta } from "@/lib/blog-meta";
import type { ExternalArticle } from "@/lib/data";

type Heading = "h2" | "h3";

function Meta({ post }: { post: PostMeta }) {
  return (
    <span className="num flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
      <time dateTime={post.date}>{formatDate(post.date)}</time>
      <span className="text-dim">/</span>
      <span>{post.readingMinutes} min read</span>
      {post.draft && <span className="rounded-full border border-accent/50 px-2 text-xs text-accent">draft</span>}
    </span>
  );
}

function Tags({ tags, max }: { tags: string[]; max: number }) {
  if (tags.length === 0) return null;
  const rest = tags.length - max;
  return (
    <span className="flex flex-wrap gap-2">
      {tags.slice(0, max).map((t) => (
        <span key={t} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
          {t}
        </span>
      ))}
      {rest > 0 && <span className="px-1 py-0.5 text-xs text-dim">+{rest}</span>}
    </span>
  );
}

/** Card for grids. `featured` spans the full row with a larger title. */
export function PostCard({ post, featured = false, as: H = "h2" }: { post: PostMeta; featured?: boolean; as?: Heading }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className={`group relative flex h-full flex-col rounded-2xl border border-line bg-surface/60 transition-colors duration-300 hover:border-muted/40 hover:bg-raised/70 ${
        featured ? "p-6 md:p-10" : "p-6"
      }`}
    >
      <span className="flex items-center justify-between gap-4">
        <Meta post={post} />
        {featured && (
          <span className="route inline-flex items-center gap-2 text-xs">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden />
            {post.featured ? "featured" : "latest"}
          </span>
        )}
      </span>
      <H
        className={`mt-4 font-semibold tracking-[-0.03em] text-fg text-balance transition-colors group-hover:text-accent ${
          featured ? "text-2xl md:text-4xl md:leading-[1.1]" : "text-xl leading-snug"
        }`}
      >
        {post.title}
      </H>
      <p className={`mt-3 text-muted ${featured ? "max-w-[62ch] md:text-lg" : "line-clamp-3"}`}>{post.description}</p>
      <span className="mt-auto flex items-end justify-between gap-4 pt-6">
        <Tags tags={post.tags} max={featured ? 6 : 3} />
        <ArrowRight
          aria-hidden
          size={featured ? 22 : 18}
          className="shrink-0 text-muted transition-transform duration-500 ease-bounce group-hover:translate-x-1 group-hover:text-accent"
        />
      </span>
    </Link>
  );
}

/** One-line row for short lists (home page, under the featured card). */
export function PostRow({ post, as: H = "h3" }: { post: PostMeta; as?: Heading }) {
  return (
    <Link href={`/blog/${post.slug}`} className="group flex items-center gap-4 py-4 md:gap-6">
      {/* Date above the title on phones, in its own column from sm up. */}
      <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-6">
        <time dateTime={post.date} className="num w-28 shrink-0 whitespace-nowrap text-sm text-muted">
          {formatDate(post.date)}
        </time>
        <H className="min-w-0 flex-1 text-lg font-medium tracking-[-0.02em] text-fg transition-colors group-hover:text-accent">
          {post.title}
          {post.draft && <span className="ml-2 align-middle text-xs text-accent">draft</span>}
        </H>
      </span>
      <ArrowRight
        aria-hidden
        size={16}
        className="shrink-0 text-muted transition-transform duration-500 ease-bounce group-hover:translate-x-1 group-hover:text-accent"
      />
    </Link>
  );
}

export function EmptyPosts({ text }: { text?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-6 py-10">
      <p className="text-fg">No posts yet.</p>
      <p className="mt-1 text-muted">
        {text ?? "The first one is being written. Subscribe via RSS to get it when it ships."}
      </p>
    </div>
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
