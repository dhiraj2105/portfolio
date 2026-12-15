import Link from "next/link";
import { ArrowRight, Rss } from "lucide-react";

import { EmptyPosts, ExternalList, PostCard, PostRow } from "@/components/blog/PostList";
import SectionHeader from "@/components/ui/SectionHeader";
import { getAllPosts, pickFeatured } from "@/lib/blog";
import { externalWriting } from "@/lib/data";

export default function Writing() {
  // One featured card plus two compact rows keeps this section the same height
  // however many posts exist; the full list, search and tags live on /blog.
  const posts = getAllPosts();
  const featured = pickFeatured(posts);
  const more = posts.filter((p) => p !== featured).slice(0, 2);

  return (
    <section id="writing" aria-labelledby="writing-title" className="border-t border-line py-28 md:py-36">
      <div className="container-page grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
        <div>
          <SectionHeader
            id="writing-title"
            route="/blog"
            title="Writing"
            intro="Notes on backend systems and building things from first principles."
          />
          <div className="reveal mt-8 flex flex-wrap gap-3">
            <Link
              href="/blog"
              data-magnetic="0.25"
              className="inline-flex items-center rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:border-muted/60"
            >
              Go to the blog
            </Link>
            <a
              href="/blog/rss.xml"
              data-magnetic="0.25"
              className="group inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-muted transition-colors hover:text-fg"
            >
              <Rss size={14} className="transition-transform duration-500 ease-bounce group-hover:rotate-12" aria-hidden /> RSS
            </a>
          </div>
        </div>

        <div className="reveal space-y-12">
          {featured ? (
            <div>
              <PostCard post={featured} featured as="h3" />
              {more.length > 0 && (
                <ul className="mt-2 divide-y divide-line">
                  {more.map((p) => (
                    <li key={p.slug}>
                      <PostRow post={p} />
                    </li>
                  ))}
                </ul>
              )}
              {posts.length > 1 + more.length && (
                <Link
                  href="/blog"
                  className="group mt-4 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-fg"
                >
                  All {posts.length} posts
                  <ArrowRight size={14} aria-hidden className="transition-transform duration-500 ease-bounce group-hover:translate-x-1" />
                </Link>
              )}
            </div>
          ) : (
            <EmptyPosts />
          )}
          {externalWriting.length > 0 && (
            <div>
              <h3 className="mb-3 text-sm text-muted">Published elsewhere</h3>
              <ExternalList items={externalWriting} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
