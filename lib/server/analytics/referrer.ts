import "server-only";

// Referrer domain -> channel (project_plan/analytics_roadmap.md, section 5).

export type Channel = "search" | "ai" | "social" | "code" | "campaign" | "referral" | "direct";

const AI = ["chatgpt.com", "chat.openai.com", "perplexity.ai", "claude.ai", "gemini.google.com", "copilot.microsoft.com", "you.com", "phind.com"];
const SEARCH = ["bing.com", "duckduckgo.com", "search.yahoo.com", "yahoo.com", "ecosia.org", "search.brave.com", "startpage.com", "kagi.com", "baidu.com", "naver.com"];
const SOCIAL = [
  "linkedin.com", "lnkd.in", "t.co", "x.com", "twitter.com", "facebook.com", "fb.com", "instagram.com",
  "reddit.com", "news.ycombinator.com", "youtube.com", "threads.net", "bsky.app", "medium.com",
  "dev.to", "hashnode.com", "daily.dev", "discord.com", "t.me", "whatsapp.com",
];
const CODE = ["github.com", "github.io", "gitlab.com", "npmjs.com", "stackoverflow.com", "stackexchange.com", "codepen.io"];

const has = (host: string, list: string[]) => list.some((d) => host === d || host.endsWith(`.${d}`));

export function channelOf(host: string | undefined, hasUtm: boolean): Channel {
  if (hasUtm) return "campaign";
  if (!host) return "direct";
  if (has(host, AI)) return "ai";
  if (/(^|\.)google\.[a-z.]+$/.test(host) || /(^|\.)yandex\.[a-z.]+$/.test(host) || has(host, SEARCH)) return "search";
  if (has(host, SOCIAL)) return "social";
  if (has(host, CODE)) return "code";
  return "referral";
}

/** "/blog/building-snapid" -> "/blog/[slug]". Unknown paths (404s) group as "(other)". */
export function routeOf(path: string): string {
  if (path === "/" || path === "/blog") return path;
  if (/^\/blog\/[a-z0-9-]+$/.test(path)) return "/blog/[slug]";
  return "(other)";
}
