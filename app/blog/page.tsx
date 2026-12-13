import { Rss } from "lucide-react";

import PostList from "@/components/blog/PostList";
import { JsonLd, personId } from "@/components/seo/JsonLd";
import { sortedPosts, postUrl } from "@/lib/posts";
import { createMetadata } from "@/lib/seo";
import { absoluteUrl, site } from "@/lib/site";

const description =
  "Writing by Dhiraj Kumar on backend systems, performance and building software from first principles.";

export const metadata = createMetadata({
  title: "Writing",
  description,
  path: "/blog",
});

export default function BlogIndex() {
  const list = sortedPosts();

  return (
    <section className="container-page pb-28 pt-36 md:pb-40 md:pt-44">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          "@id": absoluteUrl("/blog#blog"),
          url: absoluteUrl("/blog"),
          name: `${site.name}, writing`,
          description,
          author: { "@id": personId },
          blogPost: list.map((p) => ({
            "@type": "BlogPosting",
            headline: p.title,
            description: p.description,
            url: postUrl(p),
            ...(p.date && { datePublished: p.date }),
            author: { "@id": personId },
          })),
        }}
      />

      <p className="route rise" aria-hidden>/blog</p>
      <h1 className="type-hero rise mt-6" style={{ "--i": 1 } as React.CSSProperties}>
        Writing
      </h1>
      <div className="rise mt-8 flex flex-wrap items-end justify-between gap-6" style={{ "--i": 2 } as React.CSSProperties}>
        <p className="max-w-xl text-lg text-muted">{description}</p>
        <a
          href="/blog/rss.xml"
          className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:border-muted/60"
        >
          <Rss size={14} aria-hidden /> Subscribe via RSS
        </a>
      </div>

      <div className="rise mt-16" style={{ "--i": 3 } as React.CSSProperties}>
        <PostList posts={list} />
      </div>
    </section>
  );
}
