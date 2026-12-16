"use client";

// /blog list: featured card, search (debounced), tag filter, card grid and
// pagination. The server render is the unfiltered first page, so crawlers and
// no-JS readers get real links; state is mirrored to ?q=&tag=&page= for sharing.
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";

import { PostCard } from "@/components/blog/PostList";
import { track } from "@/lib/analytics/client";
import { pickFeatured, type PostMeta } from "@/lib/blog-meta";

const PAGE_SIZE = 9;
const DEBOUNCE_MS = 200;
const MAX_TAGS = 10;

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

function matches(post: PostMeta, terms: string[]) {
  const hay = norm(`${post.title} ${post.description} ${post.tags.join(" ")}`);
  return terms.every((t) => hay.includes(t));
}

/** Page numbers with gaps: 1 … 4 5 6 … 12 */
function pageItems(page: number, total: number): (number | "gap")[] {
  const keep = new Set([1, total, page - 1, page, page + 1]);
  const out: (number | "gap")[] = [];
  for (let i = 1; i <= total; i++) {
    if (keep.has(i)) out.push(i);
    else if (out[out.length - 1] !== "gap") out.push("gap");
  }
  return out;
}

export default function BlogBrowser({ posts }: { posts: PostMeta[] }) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [ready, setReady] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const searched = useRef("");

  // Restore state from the URL once, after hydration. It can't be read during
  // render: the page is static, so the server HTML is always the unfiltered list,
  // and reading location there would cause a hydration mismatch.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const q = sp.get("q") ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from an external system (the URL)
    setInput(q);
    setQuery(q);
    searched.current = q.trim(); // a shared ?q= link is not a search typed here
    setTag(sp.get("tag"));
    setPage(Math.max(1, Number(sp.get("page")) || 1));
    setReady(true);
  }, []);

  // Debounce typing into the actual query.
  useEffect(() => {
    if (input === query) return;
    const id = window.setTimeout(() => {
      setQuery(input);
      setPage(1);
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [input, query]);

  // Mirror state to the URL without adding history entries.
  useEffect(() => {
    if (!ready) return;
    const sp = new URLSearchParams();
    if (query.trim()) sp.set("q", query.trim());
    if (tag) sp.set("tag", tag);
    if (page > 1) sp.set("page", String(page));
    const qs = sp.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [query, tag, page, ready]);

  // "/" focuses search, like GitHub and MDN.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of posts) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    const sorted = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const top = sorted.slice(0, MAX_TAGS);
    if (tag && !top.some(([t]) => t === tag)) {
      const sel = sorted.find(([t]) => t === tag);
      if (sel) top.push(sel);
    }
    return top;
  }, [posts, tag]);

  const terms = useMemo(() => norm(query).split(/\s+/).filter(Boolean), [query]);
  const filtering = terms.length > 0 || tag !== null;
  const featured = pickFeatured(posts);

  const results = useMemo(() => {
    if (!filtering) return posts.filter((p) => p !== featured);
    return posts.filter((p) => (!tag || p.tags.includes(tag)) && matches(p, terms));
  }, [posts, featured, filtering, tag, terms]);

  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = results.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const showFeatured = !filtering && current === 1 && featured;

  // Analytics: a search counts once the query has rested for 800 ms.
  const resultCount = results.length;
  useEffect(() => {
    const q = query.trim();
    if (!ready || !q || q === searched.current) return;
    const id = window.setTimeout(() => {
      searched.current = q;
      track("search", { q, results: resultCount, ...(tag && { tag }) });
    }, 800);
    return () => window.clearTimeout(id);
  }, [query, tag, resultCount, ready]);

  const goTo = (n: number) => {
    track("page_change", { page: n });
    setPage(n);
    topRef.current?.scrollIntoView({ block: "start" });
  };
  const clear = () => {
    setInput("");
    setQuery("");
    setTag(null);
    setPage(1);
  };

  const chip = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors duration-300 ${
      active ? "border-accent/60 bg-accent/10 text-fg" : "border-line text-muted hover:border-muted/50 hover:text-fg"
    }`;

  return (
    <div ref={topRef} className="scroll-mt-28">
      <div className="flex flex-col gap-4">
        <div className="relative max-w-xl">
          <Search size={16} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <label htmlFor="blog-search" className="sr-only">
            Search posts
          </label>
          <input
            ref={inputRef}
            id="blog-search"
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                if (input) {
                  e.preventDefault();
                  setInput("");
                  setQuery("");
                  setPage(1);
                } else e.currentTarget.blur();
              }
            }}
            placeholder="Search posts"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-full border border-line bg-surface/70 py-3 pl-11 pr-12 text-fg placeholder:text-dim transition-colors focus:border-accent/60 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
          />
          {input ? (
            <button
              type="button"
              onClick={() => {
                setInput("");
                setQuery("");
                setPage(1);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-fg"
            >
              <X size={14} aria-hidden />
            </button>
          ) : (
            <kbd className="num pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 text-xs text-dim md:block">
              /
            </kbd>
          )}
        </div>

        {tags.length > 1 && (
          <div
            role="group"
            aria-label="Filter by tag"
            className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
          >
            <button type="button" aria-pressed={tag === null} onClick={() => { setTag(null); setPage(1); }} className={chip(tag === null)}>
              All <span className="num text-xs text-dim">{posts.length}</span>
            </button>
            {tags.map(([t, n]) => (
              <button
                key={t}
                type="button"
                aria-pressed={tag === t}
                onClick={() => {
                  track("tag_filter", { tag: t, on: tag !== t });
                  setTag(tag === t ? null : t);
                  setPage(1);
                }}
                className={chip(tag === t)}
              >
                {t} <span className="num text-xs text-dim">{n}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="num mt-6 text-sm text-muted" aria-live="polite">
        {filtering
          ? `${results.length} ${results.length === 1 ? "post" : "posts"}${terms.length ? ` for “${query.trim()}”` : ""}${tag ? ` in ${tag}` : ""}`
          : `${posts.length} ${posts.length === 1 ? "post" : "posts"}`}
        {pages > 1 && `, page ${current} of ${pages}`}
      </p>

      {showFeatured && (
        <div className="mt-6">
          <PostCard post={featured} featured />
        </div>
      )}

      {shown.length > 0 && (
        <ul
          {...(filtering && { "data-track": "search_select", "data-track-q": query.trim() || undefined })}
          className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {shown.map((p) => (
            <li key={p.slug}>
              <PostCard post={p} />
            </li>
          ))}
        </ul>
      )}

      {filtering && results.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-line px-6 py-10">
          <p className="text-fg">No posts match that.</p>
          <p className="mt-1 text-muted">Try a shorter search or another tag.</p>
          <button
            type="button"
            onClick={clear}
            className="mt-5 inline-flex items-center rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:border-muted/60"
          >
            Clear filters
          </button>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => goTo(current - 1)}
            disabled={current === 1}
            aria-label="Previous page"
            className="grid size-10 place-items-center rounded-full border border-line text-muted transition-colors hover:border-muted/50 hover:text-fg disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronLeft size={16} aria-hidden />
          </button>
          {pageItems(current, pages).map((it, i) =>
            it === "gap" ? (
              <span key={`gap-${i}`} className="w-6 text-center text-dim" aria-hidden>
                …
              </span>
            ) : (
              <button
                key={it}
                type="button"
                onClick={() => goTo(it)}
                aria-current={it === current ? "page" : undefined}
                aria-label={`Page ${it}`}
                className={`num grid size-10 place-items-center rounded-full text-sm transition-colors ${
                  it === current ? "bg-fg text-canvas" : "text-muted hover:bg-raised hover:text-fg"
                }`}
              >
                {it}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() => goTo(current + 1)}
            disabled={current === pages}
            aria-label="Next page"
            className="grid size-10 place-items-center rounded-full border border-line text-muted transition-colors hover:border-muted/50 hover:text-fg disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronRight size={16} aria-hidden />
          </button>
        </nav>
      )}
    </div>
  );
}
