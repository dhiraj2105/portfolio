import type { MetadataRoute } from "next";

import { getAllPosts } from "@/lib/blog";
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
  const onSite = getAllPosts()
    .filter((p) => !p.draft)
    .map((p) => ({
      url: absoluteUrl(`/blog/${p.slug}`),
      lastModified: new Date(`${p.updated ?? p.date}T00:00:00Z`),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    }));
  return [...pages, ...onSite];
}
