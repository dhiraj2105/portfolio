---
title: Your post title
description: One or two sentences. Shown in the post list, search results, social cards and RSS.
date: 2027-01-15
tags: [Backend, Redis]
draft: true
---

<!--
How to publish a post
1. Copy this file to content/blog/<slug>.md. The file name becomes the URL: /blog/<slug>.
   Files starting with "_" (like this one) are never published.
2. Fill in the front matter above. `date` is YYYY-MM-DD. Optional fields: `updated`, `tags`,
   `featured: true` (pins the post as the big card on /blog and the home page; otherwise
   the newest post is featured).
3. While `draft: true`, the post shows only in `npm run dev`. Delete that line (or set
   it to false) to publish.
4. Commit and deploy. The post is added to /blog, the home page, the RSS feed and
   the sitemap automatically.

SEO checklist (every post)
- title: 40-60 characters, with the main search phrase near the start. Becomes the <title>,
  the H1 and the social card. Don't repeat it as a "# " heading in the body.
- description: 120-160 characters, a plain sentence saying what the reader gets. It is the
  Google snippet, so write it for a person, and include the main phrase once.
- slug (the file name): short, lowercase, hyphenated, the main phrase. Never change it
  after publishing (the URL is permanent; links and rankings point at it).
- First paragraph: say the problem and who it is for, using the main phrase naturally.
- Headings: ## for sections, ### inside them. Make them descriptive (they form the table
  of contents and the #anchors people share).
- Links out: 3-8 links to primary sources (MDN, RFCs, official docs, the repo). They are
  opened in a new tab automatically.
- Links in: link to at least one page on this site (a project as /#project-<slug>, or
  another post as /blog/<slug>), and later add a link to this post from older posts.
- tags: 3-5, reusing existing tag names. They drive "Related posts" and the social card.
- Images: put them in public/blog/<slug>/, always with alt text describing the image.
- Changed something important later? Add `updated: YYYY-MM-DD`.
- After publishing: share the link where the topic's readers are (the project's README,
  GitHub, LinkedIn, dev.to with a canonical URL pointing here). See project_plan/roadmap.md.

Generated for you: canonical URL, Open Graph and Twitter tags, a social card image
(/blog/<slug>/opengraph-image), BlogPosting and BreadcrumbList JSON-LD, the sitemap entry,
the RSS item, the table of contents and "Related posts".

Supported: GitHub-flavoured Markdown (headings, lists, tables, task lists, code blocks
with a language, images, links, blockquotes). ## and ### headings form the table of
contents. Put images in public/blog/<slug>/ and reference them as /blog/<slug>/image.png.
-->

Opening paragraph: what problem this post is about and why it matters.

## A section heading

Body text, with `inline code` and a [link](https://example.com).

```ts
const answer = await cache.get(key) ?? (await db.query(key));
```

> A short quote or callout.
