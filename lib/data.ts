// Content for the home page. Plain data only (no JSX) so it can be imported
// from server and client components alike.

export type VisualKey =
  | "memoryos"
  | "miniurl"
  | "menpack"
  | "snapid"
  | "myapi"
  | "algovisual";

export type Project = {
  slug: string;
  name: string;
  context: string;
  summary: string;
  description: string;
  metric?: { value: string; label: string };
  /** Must match names in `stack` so the stack explorer can cross-link. */
  tags: string[];
  links: { live?: string; code?: string; package?: string };
  /** npm package name and first publish date (YYYY-MM-DD), for the live download count. */
  npm?: { name: string; since: string };
  visual: VisualKey;
};

export const projects: Project[] = [
  {
    slug: "memoryos",
    name: "MemoryOS",
    context: "Open source",
    summary: "Long-term memory for LLM apps, served from a vector index.",
    description:
      "A lightweight memory service that retrieves only the relevant history for a prompt, using local embedding models and pgvector search across 10K+ embeddings.",
    metric: { value: "~30%", label: "smaller prompts, with better answers" },
    tags: ["TypeScript", "Node.js", "Flask", "PostgreSQL", "Docker", "RAG"],
    links: { code: "https://github.com/dhiraj2105/mos" },
    visual: "memoryos",
  },
  {
    slug: "miniurl",
    name: "MiniUrl",
    context: "Production side project",
    summary: "A URL shortener deployed like a real product.",
    description:
      "Spring Boot and Next.js on AWS EC2 and RDS behind Nginx, with JWT auth, HTTPS and systemd. A Redis read-through cache took about 40% of the read load off the database.",
    metric: { value: "<100 ms", label: "average redirect, load-tested at 500+ req/min" },
    tags: ["Java", "Spring Boot", "Next.js", "Redis", "MySQL", "AWS", "Nginx"],
    links: {
      live: "https://miniurl-alpha.vercel.app/",
      code: "https://github.com/dhiraj2105/miniurl",
    },
    visual: "miniurl",
  },
  {
    slug: "men-pack",
    name: "Men-Pack",
    context: "Open-source CLI on npm, v3.2.2",
    summary: "From an empty folder to a production-ready Node.js API in one command.",
    description:
      "An opinionated scaffolding CLI. Pick Express, Fastify or NestJS, MongoDB, PostgreSQL or SQLite, and TypeScript or JavaScript; get security defaults, startup checks, a health endpoint, tests, Docker Compose and live OpenAPI 3.1 docs. It keeps helping after day one: generating resources with rollback on failure, with JSON output and dry runs for CI and AI agents.",
    metric: { value: "18", label: "framework, database and language combinations, every one covered by the test suite" },
    tags: ["TypeScript", "Node.js", "Express", "Fastify", "NestJS", "MongoDB", "PostgreSQL", "Docker", "CI/CD"],
    links: {
      live: "https://dhiraj2105.github.io/men-pack/",
      package: "https://www.npmjs.com/package/men-pack",
      code: "https://github.com/dhiraj2105/men-pack",
    },
    npm: { name: "men-pack", since: "2024-03-03" },
    visual: "menpack",
  },
  {
    slug: "snapid",
    name: "snapid",
    context: "Open-source library on npm, v2.0.0",
    summary: "Short IDs nobody can guess, with zero dependencies.",
    description:
      "A short, secure ID generator for Node.js, browsers and Deno. It draws from Web Crypto with rejection sampling so every character is equally likely, offers base58, base62 and hex alphabets, exact lengths from 1 to 1024, an optional time-sortable prefix and strict option validation. Ships TypeScript types and publishes from GitHub Actions with npm provenance.",
    metric: { value: "~2 kB", label: "gzipped, 0 dependencies, 128.9 bits of randomness by default" },
    tags: ["TypeScript", "JavaScript", "Node.js", "CI/CD"],
    links: {
      live: "https://dhiraj2105.github.io/snapid/",
      package: "https://www.npmjs.com/package/snapid",
      code: "https://github.com/dhiraj2105/snapid",
    },
    npm: { name: "snapid", since: "2025-10-31" },
    visual: "snapid",
  },
  {
    slug: "myapi",
    name: "MyAPI",
    context: "Backend experiment",
    summary: "A rate limiter that holds its line under load.",
    description:
      "Per-client and per-IP rate limiting for Spring Boot APIs with configurable thresholds and JWT identity. Tested with 20 concurrent clients without dropping a request.",
    metric: { value: "100 req/s", label: "per client, zero dropped requests" },
    tags: ["Java", "Spring Boot"],
    links: { code: "https://github.com/dhiraj2105/myapi-backend" },
    visual: "myapi",
  },
  {
    slug: "algovisual",
    name: "AlgoVisual",
    context: "Learning tool",
    summary: "Watch sorting and search algorithms think, one step at a time.",
    description:
      "An interactive DSA visualizer with animated execution and live pointer tracking, built to make algorithm behaviour easy to follow.",
    tags: ["Next.js", "TypeScript", "TailwindCSS"],
    links: {
      live: "https://algovisual-six.vercel.app/",
      code: "https://github.com/dhiraj2105/algovisual",
    },
    visual: "algovisual",
  },
];

export type Role = {
  title: string;
  company: string;
  start: string;
  end: string;
  /** ISO months, used to draw the timeline. `to: null` means current. */
  from: string;
  to: string | null;
  points: string[];
};

export const experience: Role[] = [
  {
    title: "Software Developer",
    company: "Kimbly Labs",
    start: "Jan 2026",
    end: "Now",
    from: "2026-01",
    to: null,
    points: [
      "Architected algorithmic trading platforms in Flask, Python, MySQL and Redis, integrated with 3 broker APIs for automated execution across 10+ instruments.",
      "Brought average order-execution latency from 800 ms to 300 ms with Redis caching, query optimization and Linux deployment tuning.",
    ],
  },
  {
    title: "Full Stack Developer Intern",
    company: "Ritz Media World",
    start: "May 2025",
    end: "Jul 2025",
    from: "2025-05",
    to: "2025-07",
    points: [
      "Shipped features across Next.js, Node.js and MySQL; optimized queries for 20% faster API responses and 15% faster page loads.",
      "Built Python ETL pipelines that migrated 2K+ records at 99.9% accuracy with no critical downtime.",
    ],
  },
  {
    title: "Backend Developer Intern",
    company: "To-Let Globe",
    start: "Dec 2024",
    end: "Feb 2025",
    from: "2024-12",
    to: "2025-02",
    points: [
      "Built APIs for a chatbot with context-aware routing, cutting bounce rate by 5%.",
      "Improved navigation flows for a 12% lift in user flow and engagement.",
    ],
  },
];

export const education = [
  { degree: "Master of Computer Applications", school: "COER University, Roorkee", years: "2024–2026" },
  { degree: "Bachelor of Computer Applications", school: "COER University, Roorkee", years: "2021–2024" },
];

export const achievements = ["3rd place, Manthan National Level Hackathon"];

export type StackGroup = { name: string; items: string[] };

export const stack: StackGroup[] = [
  { name: "Languages", items: ["TypeScript", "JavaScript", "Python", "Java", "C++"] },
  { name: "Backend", items: ["Node.js", "Flask", "FastAPI", "Spring Boot", "REST APIs"] },
  { name: "Frontend", items: ["Next.js", "React", "TailwindCSS"] },
  { name: "Data", items: ["PostgreSQL", "MySQL", "Redis", "MongoDB"] },
  { name: "Infrastructure", items: ["AWS", "Docker", "Nginx", "Linux", "CI/CD", "RAG"] },
];

/** Where each technology shows up, built from project and role tags. */
export const usage: Record<string, string[]> = (() => {
  const map: Record<string, string[]> = {};
  for (const p of projects) {
    for (const t of p.tags) (map[t] ??= []).push(p.name);
  }
  // Work done in jobs (not listed under personal projects)
  for (const t of ["Python", "Flask", "Redis", "MySQL", "Linux", "REST APIs"]) {
    (map[t] ??= []).unshift("Kimbly Labs");
  }
  (map["Next.js"] ??= []).push("Ritz Media World");
  (map["Node.js"] ??= []).push("Ritz Media World", "To-Let Globe");
  (map["MySQL"] ??= []).push("Ritz Media World");
  (map["Python"] ??= []).push("Ritz Media World ETL");
  (map["REST APIs"] ??= []).push("Ritz Media World", "To-Let Globe");
  (map["React"] ??= []).push("MiniUrl", "AlgoVisual");
  return map;
})();

/** Articles published elsewhere. Kept separate from on-site blog posts (content/blog). */
export type ExternalArticle = { title: string; url: string; outlet: string };

export const externalWriting: ExternalArticle[] = [
  {
    title: "How to create a programming language from scratch",
    url: "https://medium.com/@dkskp2005/how-to-create-a-programming-language-from-scratch-26c8d5af7137",
    outlet: "Medium",
  },
];
