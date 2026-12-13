import { postUrl, sortedPosts } from "@/lib/posts";
import { absoluteUrl, site } from "@/lib/site";

export const dynamic = "force-static";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function GET() {
  const items = sortedPosts()
    .map(
      (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(postUrl(p))}</link>
      <guid isPermaLink="true">${esc(postUrl(p))}</guid>
      <description>${esc(p.description)}</description>${
        p.date ? `\n      <pubDate>${new Date(p.date).toUTCString()}</pubDate>` : ""
      }${p.tags.map((t) => `\n      <category>${esc(t)}</category>`).join("")}
    </item>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(site.name)}, writing</title>
    <link>${absoluteUrl("/blog")}</link>
    <description>Writing on backend systems, performance and first principles.</description>
    <language>en</language>
    <atom:link href="${absoluteUrl("/blog/rss.xml")}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
