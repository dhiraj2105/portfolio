import { Rss } from "lucide-react";

import BlogBrowser from "@/components/blog/BlogBrowser";
import { EmptyPosts, ExternalList } from "@/components/blog/PostList";
import { JsonLd, personId } from "@/components/seo/JsonLd";
import { getAllPosts } from "@/lib/blog";
import { externalWriting } from "@/lib/data";
import { createMetadata } from "@/lib/seo";
import { absoluteUrl, site } from "@/lib/site";

const description =
  "Writing by Dhiraj Kumar on backend systems, caching, APIs and performance: how real software is built, measured and made faster, from first principles.";

export const metadata = createMetadata({
  title: "Backend engineering blog",
  description,
  path: "/blog",
  image: "/opengraph-image",
});

export default function BlogIndex() {
  const posts = getAllPosts();

  return (
    <section className="container-page pb-28 pt-36 md:pb-40 md:pt-44">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          "@id": absoluteUrl("/blog#blog"),
          url: absoluteUrl("/blog"),
          name: `${site.name}, blog`,
          description,
          author: { "@id": personId },
          blogPost: posts.map((p) => ({
            "@type": "BlogPosting",
            headline: p.title,
            description: p.description,
            url: absoluteUrl(`/blog/${p.slug}`),
            datePublished: p.date,
            ...(p.updated && { dateModified: p.updated }),
            author: { "@id": personId },
          })),
        }}
      />

      <p className="route rise" aria-hidden>/blog</p>
      <h1 className="type-hero rise mt-6" style={{ "--i": 1 } as React.CSSProperties}>
        Blog
      </h1>
      <div className="rise mt-8 flex flex-wrap items-end justify-between gap-6" style={{ "--i": 2 } as React.CSSProperties}>
        <p className="max-w-xl text-lg text-muted">{description}</p>
        <a
          href="/blog/rss.xml"
          data-magnetic="0.25" className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:border-muted/60"
        >
          <Rss size={14} aria-hidden /> Subscribe via RSS
        </a>
      </div>

      <div className="rise mt-16" style={{ "--i": 3 } as React.CSSProperties}>
        {posts.length > 0 ? <BlogBrowser posts={posts} /> : <EmptyPosts />}
      </div>

      {externalWriting.length > 0 && (
        <div className="mt-24">
          <h2 className="text-sm text-muted">Published elsewhere</h2>
          <div className="mt-3">
            <ExternalList items={externalWriting} />
          </div>
        </div>
      )}
    </section>
  );
}
