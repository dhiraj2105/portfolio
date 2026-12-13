import Link from "next/link";
import { Rss } from "lucide-react";

import PostList from "@/components/blog/PostList";
import SectionHeader from "@/components/ui/SectionHeader";
import { sortedPosts } from "@/lib/posts";

export default function Writing() {
  const latest = sortedPosts().slice(0, 3);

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
              className="inline-flex items-center rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:border-muted/60"
            >
              All writing
            </Link>
            <a
              href="/blog/rss.xml"
              className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-muted transition-colors hover:text-fg"
            >
              <Rss size={14} aria-hidden /> RSS
            </a>
          </div>
        </div>

        <div className="reveal">
          <PostList posts={latest} />
        </div>
      </div>
    </section>
  );
}
