import type { Metadata } from "next";

import { absoluteUrl, site } from "./site";

type PageMetaInput = {
  title?: string;
  description?: string;
  /** Route path, e.g. "/blog/my-post". Used for canonical + og:url. */
  path?: string;
  /** Absolute or root-relative 1200x630 PNG. Defaults to the route's opengraph-image file, if any. */
  image?: string;
  /** Alt text for `image`. */
  imageAlt?: string;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  tags?: string[];
  noIndex?: boolean;
};

/**
 * Per-page metadata helper. Use from any future route (blog posts,
 * newsletter archive, etc.):
 *
 *   export const metadata = createMetadata({ title: "Post", path: "/blog/post", type: "article" });
 *
 * or inside `generateMetadata` for dynamic routes.
 */
export function createMetadata({
  title,
  description = site.description,
  path = "/",
  image,
  imageAlt,
  type = "website",
  publishedTime,
  modifiedTime,
  tags,
  noIndex,
}: PageMetaInput = {}): Metadata {
  const url = absoluteUrl(path);
  // Only set when given: an explicit image here would override a route's own
  // opengraph-image file. Pages whose openGraph is set here but have no image
  // file pass one: /blog uses "/opengraph-image", posts their
  // /blog/<slug>/opengraph-image route.
  const images = image
    ? [{ url: image, width: 1200, height: 630, type: "image/png", ...(imageAlt && { alt: imageAlt }) }]
    : undefined;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type,
      url,
      title: title ?? site.title,
      description,
      siteName: site.name,
      locale: site.locale,
      ...(images && { images }),
      ...(type === "article" && {
        publishedTime,
        modifiedTime,
        authors: [site.url],
        tags,
      }),
    },
    twitter: {
      card: "summary_large_image",
      title: title ?? site.title,
      description,
      creator: site.twitterHandle,
      ...(images && { images: images.map((i) => i.url) }),
    },
    ...(noIndex && { robots: { index: false, follow: true } }),
  };
}
