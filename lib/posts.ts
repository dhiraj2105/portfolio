// Writing registry. Today every entry is external (Medium). When on-site posts
// ship, add entries without `url`, create app/blog/[slug]/page.tsx that
// renders them, and they flow automatically into /blog, the home page,
// the RSS feed and the sitemap.

import { absoluteUrl } from "./site";

export type Post = {
  slug: string;
  title: string;
  description: string;
  /** ISO date. Optional for external posts whose date isn't recorded. */
  date?: string;
  tags: string[];
  /** Set for posts hosted elsewhere. */
  external?: { url: string; outlet: string };
};

export const posts: Post[] = [
  {
    slug: "programming-language-from-scratch",
    title: "How to create a programming language from scratch",
    description:
      "A walkthrough of building a programming language from the ground up.",
    tags: ["Programming languages"],
    external: {
      url: "https://medium.com/@dkskp2005/how-to-create-a-programming-language-from-scratch-26c8d5af7137",
      outlet: "Medium",
    },
  },
];

export const postUrl = (p: Post) => p.external?.url ?? absoluteUrl(`/blog/${p.slug}`);
export const postHref = (p: Post) => p.external?.url ?? `/blog/${p.slug}`;

/** Newest first; undated posts last. */
export const sortedPosts = () =>
  [...posts].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
