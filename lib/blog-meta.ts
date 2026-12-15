// Post metadata helpers with no Node APIs, so client components can import them.
// lib/blog.ts (server-only, reads the Markdown files) re-exports everything here.

export type PostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  tags: string[];
  draft: boolean;
  /** Pinned as the featured post on /blog and the home page. */
  featured: boolean;
  readingMinutes: number;
  wordCount: number;
};

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

/** The newest post marked `featured: true`, otherwise the newest post. Expects newest-first input. */
export const pickFeatured = (posts: PostMeta[]) => posts.find((p) => p.featured) ?? posts[0];
