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
2. Fill in the front matter above. `date` is YYYY-MM-DD. Optional fields: `updated`, `tags`.
3. While `draft: true`, the post shows only in `npm run dev`. Delete that line (or set
   it to false) to publish.
4. Commit and deploy. The post is added to /blog, the home page, the RSS feed and
   the sitemap automatically.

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
