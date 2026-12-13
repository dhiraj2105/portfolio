import type { MetadataRoute } from "next";

import { posts } from "@/lib/posts";
import { absoluteUrl } from "@/lib/site";

// Add new top-level routes here. Blog posts are added automatically.
const routes: { path: string; changeFrequency: "weekly" | "monthly"; priority: number }[] = [
  { path: "/", changeFrequency: "monthly", priority: 1 },
  { path: "/blog", changeFrequency: "weekly", priority: 0.7 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = routes.map((r) => ({
    url: absoluteUrl(r.path),
    lastModified: new Date(),
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
  // On-site posts only; external ones belong to their host's sitemap.
  const onSite = posts
    .filter((p) => !p.external)
    .map((p) => ({
      url: absoluteUrl(`/blog/${p.slug}`),
      lastModified: p.date ? new Date(p.date) : new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    }));
  return [...pages, ...onSite];
}
