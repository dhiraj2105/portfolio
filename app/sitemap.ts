import type { MetadataRoute } from "next";

import { getAllPosts } from "@/lib/blog";
import { absoluteUrl } from "@/lib/site";

// Add new top-level routes here. Blog posts are added automatically.
const routes: { path: string; changeFrequency: "weekly" | "monthly"; priority: number }[] = [
  { path: "/", changeFrequency: "monthly", priority: 1 },
  { path: "/blog", changeFrequency: "weekly", priority: 0.7 },
];

// lastModified must be a real change date: Google stops trusting it if it
// moves on every deploy. Posts use their own date; /blog uses the newest post;
// the home page leaves it out (it has no single "changed" date).
export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts().filter((p) => !p.draft);
  const newest = posts.map((p) => p.updated ?? p.date).sort().at(-1);
  const pages = routes.map((r) => ({
    url: absoluteUrl(r.path),
    ...(r.path === "/blog" && newest && { lastModified: new Date(`${newest}T00:00:00Z`) }),
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
  const onSite = posts.map((p) => ({
    url: absoluteUrl(`/blog/${p.slug}`),
    lastModified: new Date(`${p.updated ?? p.date}T00:00:00Z`),
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));
  return [...pages, ...onSite];
}
