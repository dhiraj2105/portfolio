import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { JsonLd, personId } from "@/components/seo/JsonLd";
import { PostRow } from "@/components/blog/PostList";
import { formatDate, getAllPosts, getPost, getRelatedPosts } from "@/lib/blog";
import { createMetadata } from "@/lib/seo";
import { absoluteUrl, site } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

// Only posts that exist at build time are served; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return createMetadata({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
    image: `/blog/${post.slug}/opengraph-image`,
    imageAlt: post.title,
    type: "article",
    publishedTime: post.date,
    modifiedTime: post.updated,
    tags: post.tags,
    noIndex: post.draft,
  });
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const showToc = post.headings.length >= 3;
  const url = absoluteUrl(`/blog/${post.slug}`);
  const related = getRelatedPosts(post.slug);

  return (
    <article className="container-page pb-28 pt-32 md:pb-40 md:pt-40">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BlogPosting",
              headline: post.title,
              description: post.description,
              url,
              mainEntityOfPage: url,
              datePublished: post.date,
              dateModified: post.updated ?? post.date,
              keywords: post.tags.join(", "),
              wordCount: post.wordCount,
              inLanguage: "en",
              author: {
                "@id": personId,
                "@type": "Person",
                name: site.name,
                url: site.url,
              },
              publisher: { "@id": personId },
              image: `${url}/opengraph-image`,
              isPartOf: {
                "@type": "Blog",
                "@id": absoluteUrl("/blog#blog"),
                url: absoluteUrl("/blog"),
              },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Home",
                  item: site.url,
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "Blog",
                  item: absoluteUrl("/blog"),
                },
                {
                  "@type": "ListItem",
                  position: 3,
                  name: post.title,
                  item: url,
                },
              ],
            },
          ],
        }}
      />

      <Link
        href="/blog"
        className="rise inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-fg"
      >
        <ArrowLeft size={15} aria-hidden /> All posts
      </Link>

      <header
        className="rise mt-10 max-w-3xl"
        style={{ "--i": 1 } as React.CSSProperties}
      >
        <p className="num flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <time dateTime={post.date}>{formatDate(post.date)}</time>
          <span className="text-dim">/</span>
          <span>{post.readingMinutes} min read</span>
          {post.updated && (
            <>
              <span className="text-dim">/</span>
              <span>
                updated{" "}
                <time dateTime={post.updated}>{formatDate(post.updated)}</time>
              </span>
            </>
          )}
          {post.draft && (
            <span className="rounded-full border border-accent/50 px-2 text-xs text-accent">
              draft
            </span>
          )}
        </p>
        <h1 className="mt-5 text-[clamp(2.4rem,5.5vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
          {post.title}
        </h1>
        {post.description && (
          <p className="mt-6 text-xl leading-relaxed text-muted">
            {post.description}
          </p>
        )}
        {post.tags.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-2">
            {post.tags.map((t) => (
              <li
                key={t}
                className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted"
              >
                {t}
              </li>
            ))}
          </ul>
        )}
      </header>

      <div
        className={`rise mt-14 border-t border-line pt-12 ${showToc ? "xl:grid xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-16" : ""}`}
        style={{ "--i": 2 } as React.CSSProperties}
      >
        <div
          data-read-min={post.readingMinutes}
          className="prose-post max-w-[70ch]"
          dangerouslySetInnerHTML={{ __html: post.html }}
        />

        {showToc && (
          <nav aria-label="On this page" className="hidden xl:block">
            <div className="sticky top-28">
              <p className="text-sm text-muted">On this page</p>
              <ul data-track="toc_click" className="mt-4 space-y-2.5 border-l border-line text-sm">
                {post.headings.map((h) => (
                  <li key={h.id} className={h.depth === 3 ? "pl-7" : "pl-4"}>
                    <a
                      href={`#${h.id}`}
                      className="text-muted transition-colors hover:text-fg"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        )}
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mt-20 max-w-[70ch]">
          <h2 id="related-title" className="text-sm text-muted">
            Related posts
          </h2>
          <ul data-track="related_click" className="mt-3 divide-y divide-line border-y border-line">
            {related.map((p) => (
              <li key={p.slug}>
                <PostRow post={p} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-20 flex max-w-[70ch] flex-wrap items-center justify-between gap-6 border-t border-line pt-8">
        <p className="text-muted">
          Written by{" "}
          <Link href="/" rel="author" className="link-underline text-fg">
            {site.name}
          </Link>
          , software engineer.
        </p>
        <Link
          href="/blog"
          data-magnetic="0.25"
          className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-fg hover:border-muted/60"
        >
          <ArrowLeft size={14} aria-hidden /> More posts
        </Link>
      </footer>
    </article>
  );
}
