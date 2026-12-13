// On-site blog: Markdown files in content/blog/*.md, read at build time.
// Server-only (uses fs). Files starting with "_" are ignored (see _template.md).
//
// Front matter:
//   ---
//   title: My post
//   description: One or two sentences for the list, SEO and RSS.
//   date: 2027-01-15
//   updated: 2027-02-01      (optional)
//   tags: [Redis, Caching]   (optional)
//   draft: true              (optional; drafts show only in `npm run dev`)
//   ---

import fs from "node:fs";
import path from "node:path";
import { Marked, type Tokens } from "marked";

const DIR = path.join(process.cwd(), "content", "blog");

export type PostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  tags: string[];
  draft: boolean;
  readingMinutes: number;
};

export type Post = PostMeta & { html: string; headings: { id: string; text: string; depth: number }[] };

function parseFrontMatter(raw: string): { data: Record<string, string | string[] | boolean>; body: string } {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  const data: Record<string, string | string[] | boolean> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i === -1 || line.trimStart().startsWith("#")) continue;
    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();
    if (value.startsWith("[") && value.endsWith("]")) {
      data[key] = value
        .slice(1, -1)
        .split(",")
        .map((v) => v.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else if (value === "true" || value === "false") {
      data[key] = value === "true";
    } else {
      value = value.replace(/^["']|["']$/g, "");
      data[key] = value;
    }
  }
  return { data, body: m[2] };
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

function render(body: string) {
  const headings: Post["headings"] = [];
  const used = new Map<string, number>();
  const marked = new Marked({ gfm: true });

  marked.use({
    renderer: {
      heading(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, { tokens, depth }: Tokens.Heading) {
        const html = this.parser.parseInline(tokens);
        let id = slugify(html) || "section";
        const n = used.get(id) ?? 0;
        used.set(id, n + 1);
        if (n) id = `${id}-${n}`;
        if (depth === 2 || depth === 3) headings.push({ id, text: html.replace(/<[^>]+>/g, ""), depth });
        return `<h${depth} id="${id}"><a href="#${id}" class="anchor" aria-hidden="true" tabindex="-1">#</a>${html}</h${depth}>\n`;
      },
      link(this: { parser: { parseInline: (t: Tokens.Generic[]) => string } }, { href, title, tokens }: Tokens.Link) {
        const text = this.parser.parseInline(tokens);
        const external = /^https?:\/\//.test(href);
        const t = title ? ` title="${title}"` : "";
        return `<a href="${href}"${t}${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${text}</a>`;
      },
    },
  });

  const html = marked.parse(body, { async: false }) as string;
  return { html, headings };
}

const isProd = process.env.NODE_ENV === "production";

function readFiles() {
  if (!fs.existsSync(DIR)) return [];
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .map((file) => {
      const slug = file.replace(/\.md$/, "");
      const raw = fs.readFileSync(path.join(DIR, file), "utf8");
      const { data, body } = parseFrontMatter(raw);
      const words = body.split(/\s+/).filter(Boolean).length;
      const meta: PostMeta = {
        slug,
        title: String(data.title ?? slug),
        description: String(data.description ?? ""),
        date: String(data.date ?? ""),
        updated: data.updated ? String(data.updated) : undefined,
        tags: Array.isArray(data.tags) ? data.tags : data.tags ? [String(data.tags)] : [],
        draft: data.draft === true,
        readingMinutes: Math.max(1, Math.round(words / 220)),
      };
      return { meta, body };
    });
}

/** Published posts, newest first. Drafts are included only in development. */
export function getAllPosts(): PostMeta[] {
  return readFiles()
    .map((f) => f.meta)
    .filter((p) => !(isProd && p.draft))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getPost(slug: string): Post | null {
  const f = readFiles().find((x) => x.meta.slug === slug);
  if (!f || (isProd && f.meta.draft)) return null;
  return { ...f.meta, ...render(f.body) };
}

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
